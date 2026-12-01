import {
  AutoMovieEngineBoneIndex,
  type AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineVector3,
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
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatJoint,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import type { IHumanLimbKey } from "../compose/prepared/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { placeHumanKeys } from "../compose/prepared/placeHumanKeys";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanPathError } from "../compose/prepared/prepareHumanPathError";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrace } from "./AutoMovieMotionHumanTrace";
import { humanFrameScope } from "./internal/humanFrameScope";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import { humanReachTrajectoryArm } from "../compose/internal/humanReachTrajectoryArm";
import type { IHumanStrokeClock } from "../compose/internal/IHumanStrokeClock";
import type { IHumanStrokeStroked } from "../compose/internal/IHumanStrokeStroked";
import { humanStrokeArm } from "../compose/internal/humanStrokeArm";
import { humanStrokeClock } from "../compose/internal/humanStrokeClock";
import { humanStrokeDecisive } from "../compose/internal/humanStrokeDecisive";
import { humanStrokeMeetingFrame } from "../compose/internal/humanStrokeMeetingFrame";
import { humanStrokeSide } from "../compose/internal/humanStrokeSide";
import { humanStrokeTarget } from "../compose/internal/humanStrokeTarget";
import { humanStrokeTraceCycle } from "../compose/internal/humanStrokeTraceCycle";

/**
 * Repeats a stroke a whole number of times over a window: a wave, a hammer, a
 * saw, a stir, a screwdriver's twist, a hose's sweep, a nod.
 *
 * Each cycle swings out and back by the minimum-jerk share of each half (Flash
 * and Hogan 1985), at rest at every turn and every cycle's ends. The cycles'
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
  /**
   * A stroke repeated `count` times from `from` to `to`, each cycle's decisive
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
   * held point or the wrist. A joint stroke is one additive joint track per
   * bone, its angles keyed at 0 at each cycle's ends and at the cycle's
   * amplitude at its turn, so the swing between them is exactly the
   * minimum-jerk share. Either claims no channel, so it composes with the part
   * that holds the hand. The `sine2` envelope scales cycle n's
   * amplitude by sin²(π(n + ½)/count).
   *
   * @param context The occurrence's context.
   * @param props The phases, the stroke, its point, the count, the window, the
   *   envelope and the events prefix.
   * @returns The part: its tracks, claiming no channel, the events
   *   `<events><n>` as shares of the action, the defaults the arm's goal reads
   *   and each cycle's amplitude and period draw.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `count`) for a
   *   count that is not a positive whole number (fix: give a positive whole
   *   count); (axis `to`) for a window that does not move forward (fix: name an
   *   end instant after the start instant); (axis `until`) for a trace whose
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
    const begins: number = props.phases.at(props.from);
    const ends: number = props.phases.at(props.to);
    if (!(ends > begins))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        reason: "a repeated stroke's last cycle ends after its first begins",
        fix: "name an end instant after the start instant",
      });
    if (props.stroke.type === "joint" && props.stroke.orbit !== undefined)
      return pendingAuthoringMember(
        "AutoMovieMotionHumanRepeat.of with a joint stroke's orbit",
        [context, props],
      );
    if (props.stroke.type === "joint")
      return joint(context, props, begins, ends);
    return arm(context, props, begins, ends);
  }

  /**
   * How long a stroke repeated `count` times lasts at a pace, seconds: each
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
   * @param props The stroke, its point (for a pivot), the count and the pace.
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
 * Each cycle's ends and turn, seconds, in order: the keys a stroke rests at.
 */
function rests(clock: IHumanStrokeClock): number[] {
  return clock.bounds.flatMap((time: number, c: number): number[] =>
    c === clock.amplitudes.length
      ? [time]
      : [time, (time + clock.bounds[c + 1]!) / 2],
  );
}

/*
 * An arm stroke: one limb track on the arm, its goal fitted at each cycle's
 * ends and turn on the entry posture, where the stroke rests.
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
  const stroked: IHumanStrokeStroked = humanStrokeArm(context, {
    stroke: props.stroke,
    ...(props.effector === undefined ? {} : { effector: props.effector }),
    count: props.count,
    at: start,
    until: end,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
    ...(props.events === undefined ? {} : { events: props.events }),
    uses,
    base: held,
    reader: (goal: IAutoMovieMotionHumanEffectorGoal) =>
      humanReachTrajectoryArm(context, {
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
  // The stroke rests at each cycle's ends and turn; between two rests its
  // path (a trace's loop, a pivot's arc, a slide's line) is keyed as
  // closely as the film's refinement needs, the keys placed on the path read
  // over the entry posture and each key then fitted on the body beneath at
  // its second, whose goal a twist or an aim turns.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const rested: IAutoMovieQuaternion = held(entry).rotation!;
  function path(t: number): IAutoMovieRigidTransform {
    const goal: IAutoMovieHumanLimbGoal = stroked.hold.read(entry, t);
    return {
      position: goal.point,
      rotation: goal.rotation ?? rested,
    };
  }
  const stops: readonly number[] = rests(stroked.clock);
  const times: readonly IStrokeTime[] = stops.flatMap(
    (time: number, i: number): IStrokeTime[] =>
      i + 1 === stops.length
        ? [{ type: "stop", time }]
        : placeHumanKeys({
            times: [time, stops[i + 1]!],
            error: (keys: readonly number[]): ((t: number) => number) =>
              prepareHumanPathError(path, keys),
          })
            .slice(0, -1)
            .map(
              (time: number, j: number): IStrokeTime => ({
                type: j === 0 ? "stop" : "pass",
                time,
              }),
            ),
  );
  const under: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const resolve: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPose.prepareResolve(context);
  return prepareHumanPart({
    tracks: [
      prepareHumanLimbTrack({
        from: start,
        to: end,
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
              rotation: goal.rotation ?? held(beneath).rotation!,
            },
            pose: resolve(beneath),
          };
        }),
      }),
    ],
    events: stroked.events.map(
      (event: { name: string; seconds: number }): IAutoMovieMotionEvent => ({
        name: event.name,
        share: event.seconds / props.phases.duration,
      }),
    ),
    defaults: uses,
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
 * bone, keyed at 0 at each cycle's ends and at the cycle's amplitude at its
 * turn; each half between two of these stop keys is the minimum-jerk quintic
 * the clock's swing is (`humanStrokeSwing`).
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
    at: start,
    until: end,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
  });
  const times: number[] = rests(clock);
  return prepareHumanPart({
    tracks: (
      Object.entries(stroke.angles) as [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ][]
    ).map(
      ([bone, angles]: [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ]): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          from: start,
          to: end,
          bone,
          blend: "add",
          angles: times.map(
            (
              time: number,
              k: number,
            ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              // Odd keys are turns, where the swing is the cycle's amplitude.
              const swing: number =
                k % 2 === 1 ? clock.amplitudes[(k - 1) / 2]! : 0;
              return {
                type: "stop",
                time,
                value: {
                  x: angles[0] * swing,
                  y: angles[1] * swing,
                  z: angles[2] * swing,
                },
              };
            },
          ),
        }),
    ),
    events:
      props.events === undefined
        ? []
        : humanStrokeDecisive(stroke, clock).map(
            (time: number, n: number): IAutoMovieMotionEvent => ({
              name: `${props.events}${n + 1}`,
              share: time / props.phases.duration,
            }),
          ),
    variations: clock.variations,
  });
}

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
        humanStrokeTarget(context, effector!),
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
