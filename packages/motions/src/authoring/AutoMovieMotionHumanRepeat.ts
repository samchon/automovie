import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatJoint,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanJoints } from "../compose/internal/AutoMovieMotionHumanJoints";
import { motionHumanReachTrajectory } from "../compose/internal/motionHumanReachTrajectory";
import { motionHumanStroke } from "../compose/internal/motionHumanStroke";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanTrace } from "./AutoMovieMotionHumanTrace";
import { humanFrameScope } from "./internal/humanFrameScope";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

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
   * An arm stroke is one `reach`-stage modifier on the arm over the window. A
   * between, slide, pivot or trace stroke writes the stroke's own limb goal, so
   * the hand is expected at the stroke's start (`start`) as the window opens; a
   * trace runs its closed path once per cycle, on `AutoMovieMotionHumanTrace`'s
   * minimum-jerk path and time-optimal timing stretched over the cycle, scaled
   * about its first point by the cycle's amplitude. A meeting stroke moves the
   * acting performer's role contact along world up by the amplitude times the
   * swing, on equal cycles at the nominal amplitude that every role shares, so
   * the joined hands stay together (no draw is read). A twist or an aim turns
   * the goal the posture beneath holds (its own, or its posed hand), about the
   * held point or the wrist. A joint stroke is one `layer`-stage modifier
   * adding its angles, scaled by each cycle's swing, over the posture beneath,
   * on the channels of its bones. Either claims no channel, so it composes with
   * the part that holds the hand. The `sine2` envelope scales cycle n's
   * amplitude by sin²(π(n + ½)/count).
   *
   * @param context The occurrence's context.
   * @param props The phases, the stroke, its point, the count, the window, the
   *   envelope and the events prefix.
   * @returns The part: its one modifier, claiming no channel, the events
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function of<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (!(to > from))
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
    if (props.stroke.type === "joint") return joint(context, props, from, to);
    return arm(context, props, from, to);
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
      return (
        props.count * motionHumanStroke.traceCycle(context, props.stroke, speed)
      );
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
          transform: motionHumanStroke.meetingFrame(context, stroke),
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
 * An arm stroke: one reach-stage modifier on the arm writing the stroke's
 * limb goal, its twist or aim turning the goal the posture beneath holds.
 */
function arm<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  from: number,
  to: number,
): IAutoMovieMotionHumanAuthoring.IPart {
  const side: AutoMovieHumanSide = motionHumanStroke.side(
    context,
    props.stroke,
    props.effector,
  );
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  // The draws a goal's reaching reads (a partner's reaction time).
  const reactions: IAutoMovieMotionHumanVariation.IUse[] = [];
  const stroked: motionHumanStroke.IStroked = motionHumanStroke.arm(context, {
    stroke: props.stroke,
    ...(props.effector === undefined ? {} : { effector: props.effector }),
    count: props.count,
    at: from,
    until: to,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
    ...(props.events === undefined ? {} : { events: props.events }),
    uses,
    base: (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal =>
      held(context, posture, side),
    reader: (goal: IAutoMovieMotionHumanEffectorGoal) =>
      motionHumanReachTrajectory.arm(context, {
        side,
        goal,
        shape: "relaxed",
        opening: from,
        contact: from,
        back: 0,
        uses,
        variations: reactions,
      }),
  });
  const modifier: IAutoMovieMotionHumanModifier = {
    name: `repeat.${props.stroke.type} ${props.from}-${props.to} ${limb}`,
    stage: "reach",
    channels: [limb],
    influence: { from, to, rise: 0, fall: 0, peak: 1 },
    write: (
      write: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => ({
      ...write.posture,
      limbs: {
        ...write.posture.limbs,
        [limb]: stroked.hold.read(write.posture, write.seconds),
      },
    }),
  };
  return {
    primitives: [],
    modifiers: [modifier],
    events: stroked.events.map((event) => ({
      name: event.name,
      share: event.seconds / props.phases.duration,
    })),
    claims: [],
    defaults: uses,
    leans: [],
    attachments: [],
    variations: [...stroked.variations, ...reactions],
  };
}

/*
 * The arm's goal a posture holds: its own, else its posed hand, turn and
 * elbow.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IAutoMovieHumanLimbGoal {
  const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[`${side}Arm`];
  if (goal !== undefined) return goal;
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    humanFrameScope.posed(
      context.body,
      posture,
      new Set<AutoMovieHumanoidBone>([`${side}Hand`, `${side}LowerArm`]),
    );
  return {
    point: bones.get(`${side}Hand`)!.worldPosition,
    rotation: bones.get(`${side}Hand`)!.worldRotation,
    bend: bones.get(`${side}LowerArm`)!.worldPosition,
  };
}

/*
 * A joint stroke: its angles scaled by each cycle's swing, added over the
 * posture beneath by one layer-stage modifier on their bones' channels.
 */
function joint<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  from: number,
  to: number,
): IAutoMovieMotionHumanAuthoring.IPart {
  const stroke: IAutoMovieMotionHumanRepeatJoint =
    props.stroke as IAutoMovieMotionHumanRepeatJoint;
  const clock: motionHumanStroke.IClock = motionHumanStroke.clock(context, {
    count: props.count,
    at: from,
    until: to,
    ...(props.envelope === undefined ? {} : { envelope: props.envelope }),
  });
  const bones: AutoMovieHumanoidBone[] = Object.keys(
    stroke.angles,
  ) as AutoMovieHumanoidBone[];
  const modifier: IAutoMovieMotionHumanModifier = {
    name: `repeat.joint ${props.from}-${props.to} ${bones.join(",")}`,
    stage: "layer",
    channels: AutoMovieMotionHumanJoints.channels(stroke.angles),
    influence: { from, to, rise: 0, fall: 0, peak: 1 },
    write: (
      write: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => {
      const swing: number = motionHumanStroke.at(clock, write.seconds).swing;
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...write.posture.joints,
      };
      for (const bone of bones) {
        const was: readonly [number, number, number] = joints[bone] ?? ZERO;
        const more: readonly [number, number, number] = stroke.angles[bone]!;
        joints[bone] = [
          was[0] + more[0] * swing,
          was[1] + more[1] * swing,
          was[2] + more[2] * swing,
        ];
      }
      return { ...write.posture, joints };
    },
  };
  return {
    primitives: [],
    modifiers: [modifier],
    events:
      props.events === undefined
        ? []
        : motionHumanStroke
            .decisive(stroke, clock)
            .map((seconds: number, n: number) => ({
              name: `${props.events}${n + 1}`,
              share: seconds / props.phases.duration,
            })),
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
    variations: clock.variations,
  };
}

/*
 * The no-turn angles of a bone the posture holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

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
  const at = (target: IAutoMovieMotionFrameTarget): IAutoMovieVector3 =>
    AutoMovieMotionHumanFrame.at(context, { target, seconds: 0 }).position;
  switch (stroke.type) {
    case "between":
      return AutoMovieEngineVector3.distance(
        at(stroke.from.target),
        at(stroke.to.target),
      );
    case "slide":
      return stroke.travel;
    case "pivot": {
      const side: AutoMovieHumanSide = motionHumanStroke.side(
        context,
        stroke,
        effector,
      );
      const point: IAutoMovieVector3 = at(
        motionHumanStroke.target(context, effector!),
      );
      const joint: IAutoMovieVector3 = at({
        type: "link",
        link: stroke.about === "wrist" ? `${side}Hand` : `${side}LowerArm`,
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
