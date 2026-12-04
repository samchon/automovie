import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatJoint,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStrokeClock } from "../compose/internal/IHumanStrokeClock";
import { humanReachPathKeys } from "../compose/internal/humanReachPathKeys";
import { humanStrokeArm } from "../compose/internal/humanStrokeArm";
import { humanStrokeClock } from "../compose/internal/humanStrokeClock";
import { humanStrokeDecisive } from "../compose/internal/humanStrokeDecisive";
import { humanStrokeFramed } from "../compose/internal/humanStrokeFramed";
import { humanStrokeMeetingFrame } from "../compose/internal/humanStrokeMeetingFrame";
import { humanStrokeSide } from "../compose/internal/humanStrokeSide";
import { humanStrokeStops } from "../compose/internal/humanStrokeStops";
import { humanStrokeTraceCycle } from "../compose/internal/humanStrokeTraceCycle";
import { prepareHumanRangeLimit } from "../compose/internal/prepareHumanRangeLimit";
import { prepareHumanReachPath } from "../internal/reach-placement/prepareHumanReachPath";
import { prepareHumanReachTrajectoryArm } from "../internal/reach-placement/prepareHumanReachTrajectoryArm";
import type { IHumanLimbKey } from "../compose/prepared/IHumanLimbKey";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrace } from "./AutoMovieMotionHumanTrace";
import { humanFrameScope } from "./internal/humanFrameScope";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";

/**
 * Repeats a stroke a whole number of times over a window: a wave, a hammer, a
 * saw, a stir, a screwdriver's twist, a hose's sweep, a nod.
 *
 * An out-and-back cycle uses the minimum-jerk share of each half (Flash and
 * Hogan 1985), at rest at its turn and ends. The cycles'
 * periods and amplitudes vary from cycle to cycle by the performer
 * (`AutoMovieMotionHumanVariation.quantity`, each cycle its own draw): the
 * periods fill the window exactly, and the amplitude only shortens the stroke,
 * 12 % for a novice to 3 % for an elite (Bril et al. 2010), so a refusal judged
 * on the nominal stroke never depends on the seed. A centered aim makes equal
 * full-span cycles unless it opts into variation. Each cycle turns from the
 * centre toward both sides and back.
 *
 * Use `of` over a hand something else already holds at the stroke's start (a
 * reach's goal, a gesture's place, a grip) or for a joint stroke such as a nod:
 * it rides on top of that hold and leaves it as it found it. When the hand must
 * travel to the stroke and back as one trajectory (approach, strokes, return),
 * give the stroke as a stage of `AutoMovieMotionHumanReach.arm` instead. Both
 * draw the stroke from one generator, so they never differ in it.
 */
export namespace AutoMovieMotionHumanRepeat {
  /** The bones and signed shares of their clinical excursion. */
  export interface IJointOrbit {
    /** Bones that contribute their flexion and abduction ranges. */
    bones: readonly AutoMovieHumanoidBone[];

    /** The flexion range share at midcycle, in [-1, 1]. */
    flexion: number;

    /** The abduction range share at three quarters, in [-1, 1]. */
    abduction: number;
  }

  /**
   * Prepare a repeated joint orbit from fractions of the clinical ranges.
   *
   * Each named bone supplies its range once. An axis absent from the range
   * table contributes zero. The resulting offsets are ready for {@link of}.
   *
   * @param props The bones and each axis's signed fraction.
   * @returns The midcycle and quarter-cycle offset tables, in degrees.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for a share outside [-1, 1].
   */
  export function jointOrbit(props: IJointOrbit): IAutoMovieMotionHumanRepeatJoint {
    const flexion: number = AutoMovieMotionHumanRefusal.Bound.within(
      "flexion",
      props.flexion,
      -1,
      1,
      "share",
    );
    const abduction: number = AutoMovieMotionHumanRefusal.Bound.within(
      "abduction",
      props.abduction,
      -1,
      1,
      "share",
    );
    const angles: IAutoMovieMotionHumanJoints.Angles = {};
    const orbit: IAutoMovieMotionHumanJoints.Angles = {};
    for (const bone of props.bones) {
      const limit: ReturnType<typeof prepareHumanRangeLimit> =
        prepareHumanRangeLimit(bone);
      angles[bone] = [flexion * (limit("flexion") ?? 0), 0, 0];
      orbit[bone] = [0, abduction * (limit("abduction") ?? 0), 0];
    }
    return { type: "joint", angles, orbit };
  }

  /**
   * A stroke repeated `count` times from `start` to `end`, each cycle's decisive
   * point named `<events><n>` (n from 1) when a prefix is given: the landing at
   * the cycle's end for a pivot, the turn for every other stroke.
   *
   * An arm stroke is one limb track on the arm over the window, at rest at
   * each cycle's ends and its turn and keyed between them along the stroke's
   * path as closely as the film's refinement needs, each key's goal fitted
   * once on the body beneath at its second. A
   * between, slide, pivot or trace stroke writes the stroke's own limb goal, so
   * the hand is expected at the stroke's start (`start`) as the window opens; a
   * trace runs its closed path once per cycle, on `AutoMovieMotionHumanTrace`'s
   * minimum-jerk path and time-optimal timing stretched over the cycle, scaled
   * about its first point by the cycle's amplitude. A meeting stroke moves the
   * acting performer's role contact along world up by the amplitude times the
   * swing, on equal cycles at the nominal amplitude that every role shares, so
   * the joined hands stay together (no draw is read). A twist or an aim turns
   * the goal the posture beneath holds (its own, or its posed hand), about the
   * held point or the wrist. A joint stroke adds one track per bone. It swings
   * out and back by the minimum-jerk share, or circles through `angles` at
   * midcycle and `orbit` a quarter cycle later. Each orbit cycle returns to
   * zero added angles and rate at its ends. Either claims no channel, so it
   * composes with the part that holds the hand. The `sine2` envelope scales
   * cycle n's amplitude by sin²(π(n + ½)/count).
   *
   * @param context The occurrence's context.
   * @param props The phases, the stroke, its point, the count, the window, the
   *   envelope and the events prefix.
   * @returns The part: its tracks, claiming no channel, the events
   *   `<events><n>` in seconds from the action start, the defaults the arm's goal reads
   *   and each cycle's amplitude and period draw.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `count`) for a
   *   count that is not a positive whole number (fix: give a positive whole
   *   count); (axis `end`) for a window that does not move forward (fix: name an
   *   end instant after the start instant); (axis `end`) for a trace whose
   *   nominal cycle is shorter than its path's time-optimal timing at the
   *   hand's rate limits, `feasible` the shortest window (fix: lengthen the
   *   window, make fewer cycles, or shorten the path); as
   *   `AutoMovieMotionHumanTrace.along` refuses a trace's path; (axis
   *   `effector`) for a pivot, slide, twist or aim with no point to stroke
   *   (fix: name the effector); `affordance` (axis `effector.prop`) for a held
   *   prop no hand holds as the stroke begins (fix: take hold of the prop
   *   before the stroke); `participant` (axis `stroke.meeting`) for a meeting
   *   the performer takes no role in (fix: repeat it in a placed performer's
   *   act).
   */
  export function of<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const begins: number = props.phases.time(props.start);
    const ends: number = props.phases.time(props.end);
    if (!(ends > begins))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "end",
        value: props.end,
        reason: "a repeated stroke's last cycle ends after its first begins",
        fix: "name an end instant after the start instant",
      });
    if (props.stroke.type === "joint")
      return joint(context, props, begins, ends);
    return arm(context, props, begins, ends);
  }

  /**
   * How long a stroke repeated `count` times lasts in seconds. An authored
   * `cycleSeconds` supplies an exact duration per cycle. With a pace, each
   * cycle travels the stroke's excursion out and back, at the pace (the
   * defaults key `repeat.speed` when absent, Starke and Baber 2017's sawing).
   * The excursion is the distance between a between stroke's two targets, a
   * slide's travel, or the arc a pivot's face sweeps about the wrist or the
   * elbow on the entry posture, or a meeting's amplitude. A trace runs its
   * closed path once per cycle instead, never faster than the path's
   * time-optimal timing at the hand's rate limits
   * (`AutoMovieMotionHumanTrace.length`).
   *
   * Skill and seed change nothing here: it paces the nominal stroke, which
   * `of`'s varied cycles never exceed.
   *
   * @param context The occurrence's context.
   * @param props The stroke, its point (for a pivot), the count and its pace or cycle seconds.
   * @returns Seconds.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `count`) for a
   *   count that is not a positive whole number (fix: give a positive whole
   *   count); (axis `speed`) for a pace that is not positive (fix: give a
   *   positive pace in metres per second); (axis `stroke`) for a twist, an aim
   *   or a joint stroke, whose effector travels no distance to pace (fix: give
   *   the window's seconds outright).
   */
  export function length(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.ILength,
  ): number {
    if (!Number.isInteger(props.count) || props.count < 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "count",
        value: props.count,
        reason:
          "a repeated stroke makes a whole number of cycles, at least one",
        fix: "give a positive whole count",
      });
    if (props.cycleSeconds !== undefined)
      return props.count * props.cycleSeconds;
    const speed: number =
      props.speed ??
      (AutoMovieMotionHumanDefaults.value(context, { key: "repeat.speed" })
        .value as number);
    if (!(speed > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "speed",
        value: speed,
        reason: "a stroke paced at no speed never ends",
        fix: "give a positive pace in metres per second",
      });
    // A trace runs its closed path once per cycle, not out and back.
    if (props.stroke.type === "trace")
      return props.count * humanStrokeTraceCycle(context, props.stroke, speed);
    return (
      (props.count * 2 * excursion(context, props.stroke, props.effector)) /
      speed
    );
  }

  /**
   * Where a stroke starts, as a frame target an approach goal can take: a
   * between stroke's first goal's target, a slide's or a pivot's goal, a
   * trace's first point (`AutoMovieMotionHumanTrace.start`), a meeting's role
   * contact frame.
   *
   * Use it as the target of the goal that brings the hand to the stroke before
   * `of` takes over. Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The stroke.
   * @returns The first point's frame.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `stroke`) for a
   *   twist, an aim or a joint stroke, which start wherever the hand or the
   *   joint is (fix: approach the goal the hand holds the tool at instead).
   */
  export function start(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.IStart,
  ): IAutoMovieMotionFrameTarget {
    const stroke: IAutoMovieMotionHumanRepeat.IStroke = props.stroke;
    switch (stroke.type) {
      case "between":
        return stroke.from.target;
      case "slide":
      case "pivot":
        return stroke.goal;
      case "trace":
        return AutoMovieMotionHumanTrace.start(context, {
          path: stroke.path,
          frame: stroke.frame,
        });
      case "meeting":
        return {
          type: "world",
          transform: humanStrokeMeetingFrame(context, stroke),
        };
      case "twist":
      case "aim":
      case "joint":
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "stroke",
          value: stroke.type,
          reason: `a ${stroke.type} stroke starts wherever the hand or the joint already is`,
          fix: "approach the goal the hand holds the tool at instead",
        });
    }
  }
}

/*
 * An arm stroke: one limb track on the arm, with rests at each cycle's
 * boundaries and passes that preserve the path between them.
 */
function arm<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedPart {
  const side: AutoMovieHumanSide = humanStrokeSide(
    context,
    props.stroke,
    props.effector,
  );
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const held: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbGoal = prepareHeld(context, side);
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  // The draws a goal's reaching reads (a partner's reaction time).
  const reactions: IAutoMovieMotionHumanVariation.IUse[] = [];
  const stroked: ReturnType<typeof humanStrokeArm> = humanStrokeArm(context, {
    stroke: props.stroke,
    ...(props.effector === undefined ? {} : { effector: props.effector }),
    count: props.count,
    start,
    end,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
    ...(props.events === undefined ? {} : { events: props.events }),
    base: held,
    reader: (goal: IAutoMovieMotionHumanEffectorGoal) =>
      prepareHumanReachTrajectoryArm(context, {
        side,
        goal,
        shape: "relaxed",
        opening: start,
        contact: start,
        back: 0,
        uses,
        variations: reactions,
      }),
  });
  const under: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const path: (t: number) => IAutoMovieRigidTransform = prepareHumanReachPath(
    stroked.hold.read,
    under,
    held(context.entry.posture).rotation!,
  );
  const times: readonly IStrokeTime[] = humanReachPathKeys(path, stroked.stops);
  const resolve: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPose.prepareResolve(context);
  return prepareHumanPart({
    tracks: [
      prepareHumanLimbTrack({
        start,
        end,
        body: context.body,
        limb,
        command: "AutoMovieMotionHumanRepeat.of",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: times.map(({ type, time }: IStrokeTime): IHumanLimbKey => {
          const beneath: IAutoMovieMotionHumanPosture = under(time);
          const goal: IAutoMovieHumanLimbGoal = stroked.hold.read(
            beneath,
            time,
          );
          return {
            type,
            time,
            goal: {
              ...goal,
              rotation: (goal.rotation ?? held(beneath).rotation)!,
            },
            pose: resolve(beneath),
          };
        }),
      }),
    ],
    events: stroked.events,
    defaults: [...stroked.uses, ...uses],
    variations: [...stroked.variations, ...reactions],
  });
}

/*
 * The arm's goal a posture holds: its own, else its posed hand, turn and
 * elbow.
 */
function prepareHeld(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
  const left: boolean = side === "left";
  const hand: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const elbow: AutoMovieHumanoidBone = left ? "leftLowerArm" : "rightLowerArm";
  const handIndex: number = AutoMovieEngineBoneIndex[hand];
  const elbowIndex: number = AutoMovieEngineBoneIndex[elbow];
  const posed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = humanFrameScope.preparePosed(context.body, [
    hand,
    elbow,
  ]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal => {
    const goal: IAutoMovieHumanLimbGoal | undefined = left
      ? posture.limbs.leftArm
      : posture.limbs.rightArm;
    if (goal !== undefined) return goal;
    const bones: IAutoMovieResolvedBones = posed(posture);
    const wrist: IAutoMovieResolvedBone = bones[handIndex]!;
    return {
      point: wrist.worldPosition,
      rotation: wrist.worldRotation,
      bend: bones[elbowIndex]!.worldPosition,
    };
  };
}

/* A key's second, where a stroke rests or passes. */
interface IStrokeTime {
  type: "stop" | "pass";
  time: number;
}

/*
 * A joint stroke: its angles added over the posture beneath, one track per
 * bone. Out-and-back strokes stop at the turn. Orbits pass through both sets.
 */
function joint<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedPart {
  const stroke: IAutoMovieMotionHumanRepeatJoint =
    props.stroke as IAutoMovieMotionHumanRepeatJoint;
  const clock: IHumanStrokeClock = humanStrokeClock(context, {
    count: props.count,
    start,
    end,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
  });
  const orbit: IAutoMovieMotionHumanJoints.Angles | undefined = stroke.orbit;
  const weights: readonly (readonly [number, number])[] =
    orbit === undefined ? JOINT_SWING_WEIGHTS : JOINT_ORBIT_WEIGHTS;
  const times: number[] = humanStrokeStops(
    clock,
    orbit === undefined ? undefined : JOINT_ORBIT_RATIOS,
  );
  const keys: IJointStrokeKey[] = times.map(
    (time: number, k: number): IJointStrokeKey => {
      const phase: number = k % weights.length;
      const [primary, secondary] = weights[phase]!;
      const amplitude: number =
        phase === 0 ? 0 : clock.amplitudes[Math.floor(k / weights.length)]!;
      return {
        type: phase === 0 || orbit === undefined ? "stop" : "pass",
        time,
        primary: primary * amplitude,
        secondary: secondary * amplitude,
      };
    },
  );
  const bones: AutoMovieHumanoidBone[] = Object.keys(
    orbit === undefined ? stroke.angles : { ...stroke.angles, ...orbit },
  ) as AutoMovieHumanoidBone[];
  return prepareHumanPart({
    tracks: bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
        const angles: readonly [number, number, number] =
          stroke.angles[bone] ?? ZERO_JOINT_ANGLES;
        const shifted: readonly [number, number, number] =
          orbit?.[bone] ?? ZERO_JOINT_ANGLES;
        return prepareHumanJointTrack({
          start,
          end,
          bone,
          blend: "add",
          angles: keys.map(
            ({
              type,
              time,
              primary,
              secondary,
            }: IJointStrokeKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type,
              time,
              value: {
                x: angles[0] * primary + shifted[0] * secondary,
                y: angles[1] * primary + shifted[1] * secondary,
                z: angles[2] * primary + shifted[2] * secondary,
              },
            }),
          ),
        });
      },
    ),
    events:
      props.events === undefined
        ? []
        : humanStrokeDecisive(stroke, clock).map(
            (time: number, n: number): IAutoMovieMotionEvent => ({
              name: `${props.events}${n + 1}`,
              time,
            }),
          ),
    variations: clock.variations,
  });
}

/** A cycle key's time and the scaled weights on the two angle sets. */
interface IJointStrokeKey {
  type: "stop" | "pass";
  time: number;
  primary: number;
  secondary: number;
}

const ZERO_JOINT_ANGLES: readonly [number, number, number] = [0, 0, 0];
const JOINT_SWING_WEIGHTS: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
];

/**
 * The cosine and sine weights used by `selfAction`'s roll, with the first
 * peak at midcycle. Ease from and to zero over the outer quarters, with half
 * radius at each ramp's midpoint. The curve passes through the interior keys.
 */
const JOINT_ORBIT_WEIGHTS: readonly (readonly [number, number])[] = [
  [0, 0],
  [-Math.SQRT1_2 / 2, -Math.SQRT1_2 / 2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2 / 2, Math.SQRT1_2 / 2],
];

const JOINT_ORBIT_RATIOS: readonly number[] = JOINT_ORBIT_WEIGHTS.slice(1).map(
  (_weight: readonly [number, number], i: number): number =>
    (i + 1) / JOINT_ORBIT_WEIGHTS.length,
);

/*
 * The one-way distance a stroke's effector travels, metres.
 */
function excursion(
  context: IAutoMovieMotionHumanActionContext,
  stroke: Exclude<
    IAutoMovieMotionHumanRepeat.IStroke,
    IAutoMovieMotionHumanRepeatTrace
  >,
  effector: IAutoMovieMotionHumanRepeat.ILength["effector"],
): number {
  function at(target: IAutoMovieMotionFrameTarget): IAutoMovieVector3 {
    return prepareHumanFrame(context, target)().at(0).position;
  }
  switch (stroke.type) {
    case "between":
      return AutoMovieEngineVector3.distance(
        at(stroke.from.target),
        at(stroke.to.target),
      );
    case "slide":
      return stroke.travel;
    case "pivot": {
      const side: AutoMovieHumanSide = humanStrokeSide(
        context,
        stroke,
        effector,
      );
      const point: IAutoMovieVector3 = at(
        humanStrokeFramed(context, effector!),
      );
      const joint: IAutoMovieVector3 = at({
        type: "link",
        link:
          side === "left"
            ? stroke.about === "wrist"
              ? "leftHand"
              : "leftLowerArm"
            : stroke.about === "wrist"
              ? "rightHand"
              : "rightLowerArm",
      });
      return (
        ((Math.abs(stroke.angle) * Math.PI) / 180) *
        AutoMovieEngineVector3.distance(point, joint)
      );
    }
    case "meeting":
      return Math.abs(stroke.amplitude);
    case "twist":
    case "aim":
    case "joint":
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "stroke",
        value: stroke.type,
        reason: `a ${stroke.type} stroke turns without travelling a distance to pace`,
        fix: "give the window's seconds outright",
      });
  }
}
