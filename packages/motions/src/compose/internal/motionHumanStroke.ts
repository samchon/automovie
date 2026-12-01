import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatMeeting,
  IAutoMovieMotionHumanRepeatTrace,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanTracePath } from "./HumanTracePath";
import { motionHumanReachTrajectory } from "./motionHumanReachTrajectory";
import { motionHumanTrace } from "./motionHumanTrace";

/*
 * A repeated stroke, the one generator behind `AutoMovieMotionHumanRepeat.of`
 * and `AutoMovieMotionHumanReach`'s stroke stage (G28): the cycles' clock, the
 * out-and-back share each cycle swings by, the cycles' varied amplitudes and
 * periods, the decisive instants, and, for an arm, the limb goal at a second.
 *
 * The window [at, until] is split into `count` cycles whose periods vary by
 * the performer (each read through `AutoMovieMotionHumanVariation.quantity`
 * with the cycle as its own key) and are scaled to fill the window exactly.
 * Each cycle swings out and back by the minimum-jerk share (Flash and Hogan
 * 1985) of each half, so the stroke rests at every turn and every cycle's
 * ends, and a cycle's amplitude, which changes only where the swing is zero,
 * adds no step. The amplitude is the envelope times the performer's
 * cycle-to-cycle scatter, which only shortens a stroke (Bril et al. 2010:
 * 12 % for a novice, 3 % for an elite), so the nominal stroke bounds every
 * varied one and a refusal judged on it never depends on the seed.
 */
export namespace motionHumanStroke {
  /*
   * A stroke's clock over its window, prepared once.
   */
  export interface IClock {
    /* Each cycle's start, then the window's end: count + 1 seconds. */
    bounds: readonly number[];

    /* Each cycle's amplitude, a share of the nominal stroke in (0, 1]. */
    amplitudes: readonly number[];

    /* The draws read, for the part's report. */
    variations: IAutoMovieMotionHumanVariation.IUse[];
  }

  /*
   * Where a second falls on a stroke: its cycle and the swing there, the
   * cycle's amplitude already applied.
   */
  export interface IAt {
    cycle: number;
    share: number;
    swing: number;
  }

  /*
   * What an arm stroke needs: the stroke, its point, the window, the events
   * prefix and envelope, the read the trajectory holds before it, and the read
   * of a still effector goal (the trajectory's per-goal reader).
   */
  export interface IArm {
    stroke: IAutoMovieMotionHumanRepeat.IStroke;
    effector?: IAutoMovieMotionHumanEffector;
    count: number;
    at: number;
    until: number;
    events?: string;
    envelope?: "flat" | "sine2";
    base?: motionHumanReachTrajectory.Read;
    reader: (
      goal: IAutoMovieMotionHumanEffectorGoal,
    ) => motionHumanReachTrajectory.Read;
    /* Where the defaults the stroke reads are reported (a trace's limits). */
    uses?: IAutoMovieMotionHumanDefault.IUse[];
  }

  /*
   * An arm stroke: the trajectory hold over its window, the clock its cycles
   * run on, its events in seconds since the action's start, and the draws
   * read.
   */
  export interface IStroked {
    hold: motionHumanReachTrajectory.IHold;
    clock: IClock;
    events: readonly { name: string; seconds: number }[];
    variations: IAutoMovieMotionHumanVariation.IUse[];
  }

  /*
   * The cycles' clock over a window. Refuses with `parameter` (axis `count`)
   * for a count that is not a positive whole number, and (axis `until`) for a
   * window that does not move forward.
   */
  export function clock(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      count: number;
      at: number;
      until: number;
      envelope?: "flat" | "sine2";
    },
  ): IClock {
    if (!Number.isInteger(props.count) || props.count < 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "count",
        value: props.count,
        reason:
          "a repeated stroke makes a whole number of cycles, at least one",
        fix: "give a positive whole count",
      });
    if (!(props.until > props.at))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "until",
        value: props.until,
        feasible: {
          kind: "range",
          minimum: props.at,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: "a repeated stroke's last cycle ends after its first begins",
        fix: "name an end instant after the start instant",
      });
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const periods: number[] = [];
    const amplitudes: number[] = [];
    for (let n: number = 0; n < props.count; ++n) {
      const period: IAutoMovieMotionHumanVariation.IQuantified =
        AutoMovieMotionHumanVariation.quantity(context, {
          range: { ...PERIOD, key: `${PERIOD.key}.${n}` },
        });
      const amplitude: IAutoMovieMotionHumanVariation.IQuantified =
        AutoMovieMotionHumanVariation.quantity(context, {
          range: { ...AMPLITUDE, key: `${AMPLITUDE.key}.${n}` },
        });
      variations.push(period.use, amplitude.use);
      periods.push(period.value);
      // Folded about the nominal stroke: the scatter only shortens it.
      const scattered: number = 1 - Math.abs(amplitude.value - 1);
      const envelope: number =
        props.envelope === "sine2"
          ? Math.sin((Math.PI * (n + 0.5)) / props.count) ** 2
          : 1;
      amplitudes.push(envelope * scattered);
    }
    const total: number = periods.reduce((a: number, b: number) => a + b, 0);
    const bounds: number[] = [props.at];
    let elapsed: number = 0;
    for (let n: number = 0; n < props.count; ++n) {
      elapsed += periods[n]!;
      bounds.push(
        n === props.count - 1
          ? props.until
          : props.at + ((props.until - props.at) * elapsed) / total,
      );
    }
    return { bounds, amplitudes, variations };
  }

  /*
   * The clock a meeting stroke's roles share: `count` equal cycles over the
   * window, each at the nominal amplitude, no draw read. Two partners pumping
   * one joined contact move as one, so neither performer's scatter applies:
   * every role lays the same cycles over the same film window, read through
   * its phases, and the contact stays shared. Refuses as `clock` does.
   */
  export function shared(props: {
    count: number;
    at: number;
    until: number;
    envelope?: "flat" | "sine2";
  }): IClock {
    if (!Number.isInteger(props.count) || props.count < 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "count",
        value: props.count,
        reason:
          "a repeated stroke makes a whole number of cycles, at least one",
        fix: "give a positive whole count",
      });
    if (!(props.until > props.at))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "until",
        value: props.until,
        feasible: {
          kind: "range",
          minimum: props.at,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: "a repeated stroke's last cycle ends after its first begins",
        fix: "name an end instant after the start instant",
      });
    const bounds: number[] = [];
    const amplitudes: number[] = [];
    for (let n: number = 0; n < props.count; ++n) {
      bounds.push(props.at + ((props.until - props.at) * n) / props.count);
      amplitudes.push(
        props.envelope === "sine2"
          ? Math.sin((Math.PI * (n + 0.5)) / props.count) ** 2
          : 1,
      );
    }
    bounds.push(props.until);
    return { bounds, amplitudes, variations: [] };
  }

  /*
   * The acting performer's contact frame in a meeting stroke's shared
   * meeting: its role's frame, world. Refuses with `participant` (axis
   * `stroke.meeting`) when the performer takes no role in it.
   */
  export function meetingFrame(
    context: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanRepeatMeeting,
  ): IAutoMovieRigidTransform {
    const role = stroke.meeting.meeting.roles.find(
      (r): boolean => r.subject === context.subject,
    );
    const frame: IAutoMovieRigidTransform | undefined =
      role === undefined ? undefined : stroke.meeting.frames[role.name];
    if (frame === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "stroke.meeting",
        value: context.subject,
        feasible: {
          kind: "alternatives",
          values: stroke.meeting.meeting.roles.map((r) => r.subject),
        },
        reason: `${context.subject} takes no role with a contact in the ${stroke.meeting.meeting.kind} meeting`,
        fix: "repeat the stroke in the act of a performer the meeting places",
      });
    return frame;
  }

  /*
   * Where a second falls on the clock: the first cycle's start before the
   * window, the last cycle's end after it.
   */
  export function at(clock: IClock, seconds: number): IAt {
    const last: number = clock.amplitudes.length - 1;
    if (seconds <= clock.bounds[0]!) return { cycle: 0, share: 0, swing: 0 };
    if (seconds >= clock.bounds[last + 1]!)
      return { cycle: last, share: 1, swing: 0 };
    let cycle: number = 0;
    while (seconds >= clock.bounds[cycle + 1]!) ++cycle;
    const share: number =
      (seconds - clock.bounds[cycle]!) /
      (clock.bounds[cycle + 1]! - clock.bounds[cycle]!);
    return { cycle, share, swing: clock.amplitudes[cycle]! * swing(share) };
  }

  /*
   * The out-and-back share of a cycle: out by the minimum-jerk share over the
   * first half, back by it over the second, at rest at both ends and at the
   * turn.
   */
  export function swing(share: number): number {
    return share < 0.5
      ? AutoMovieEngineMotionSampling.minimumJerkShare(2 * share)
      : AutoMovieEngineMotionSampling.minimumJerkShare(2 - 2 * share);
  }

  /*
   * Each cycle's decisive instant, seconds: a strike's landing at the cycle's
   * end for a pivot, the turn for every other stroke.
   */
  export function decisive(
    stroke: IAutoMovieMotionHumanRepeat.IStroke,
    clock: IClock,
  ): number[] {
    const landing: boolean = stroke.type === "pivot";
    return clock.amplitudes.map((_: number, n: number): number =>
      landing
        ? clock.bounds[n + 1]!
        : (clock.bounds[n]! + clock.bounds[n + 1]!) / 2,
    );
  }

  /*
   * The arm a stroke moves: the side of its own effector, or of the point the
   * command names. Refuses as `arm` does for a missing or non-arm point.
   */
  export function side(
    context: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanRepeat.IStroke,
    effector: IAutoMovieMotionHumanEffector | undefined,
  ): AutoMovieHumanSide {
    if (stroke.type === "between") return sideOf(context, stroke.from.effector);
    return sideOf(
      context,
      needed(effector === undefined ? {} : { effector }, stroke),
    );
  }

  /*
   * An effector's frame target: a held prop's site as an offset on the held
   * prop, a hand surface's socket.
   */
  export function target(
    context: IAutoMovieMotionHumanActionContext,
    effector: IAutoMovieMotionHumanEffector,
  ): IAutoMovieMotionFrameTarget {
    return framed(context, effector);
  }

  /*
   * How long one cycle of a trace stroke takes at a pace, seconds: the
   * closed path's length over the pace, never less than its time-optimal
   * timing at the hand's rate limits.
   */
  export function traceCycle(
    context: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanRepeatTrace,
    speed: number,
  ): number {
    const closed: IAutoMovieVector3[] = traceLoop(context, stroke);
    return Math.max(
      HumanTracePath.length(closed) / speed,
      traceTimed(context, closed, undefined).duration,
    );
  }

  /*
   * An arm's stroke as one trajectory hold. Refuses with `parameter` (axis
   * `effector`) for a pivot, slide, twist or aim with no point to stroke, and
   * as the clock refuses.
   */
  export function arm(
    context: IAutoMovieMotionHumanActionContext,
    props: IArm,
  ): IStroked {
    const timing: IClock =
      props.stroke.type === "meeting" ||
      (props.stroke.type === "aim" &&
        props.stroke.mode === "centered" &&
        !props.stroke.vary)
        ? shared(props)
        : clock(context, props);
    const read: motionHumanReachTrajectory.Read = strokeRead(
      context,
      props,
      timing,
    );
    const events: { name: string; seconds: number }[] =
      props.events === undefined
        ? []
        : decisive(props.stroke, timing).map((seconds: number, n: number) => ({
            name: `${props.events}${n + 1}`,
            seconds,
          }));
    return {
      hold: { from: props.at, to: props.until, read },
      clock: timing,
      events,
      variations: timing.variations,
    };
  }
}

/*
 * The cycle-to-cycle amplitude of a repeated stroke as a share of its nominal
 * extent: nominal for every performer, scattered 12 % for a novice and 3 % for
 * an elite, all of it trial to trial.
 */
const AMPLITUDE: IAutoMovieMotionHumanVariation.IRange = {
  key: "repeat.amplitude",
  novice: 1,
  elite: 1,
  unit: "",
  source: {
    type: "cited",
    citation:
      "Bril, Rein, Nonaka, Wenban-Smith and Dietrich 2010, J Exp Psychol Hum Percept Perform 36(4):825-839, amplitude CV of experts and novices",
  },
  scatter: [0.12, 0.03],
  style: 0,
};

/*
 * The cycle-to-cycle period of a repeated stroke as a share of the mean, all
 * of it trial to trial.
 */
const PERIOD: IAutoMovieMotionHumanVariation.IRange = {
  key: "repeat.period",
  novice: 1,
  elite: 1,
  unit: "",
  axis: "timing",
  source: {
    type: "provisional",
    missing:
      "the cycle-to-cycle period CV of a repeated hand stroke for a novice and an elite",
  },
  scatter: [0.06, 0.02],
  style: 0,
};

/*
 * The limb goal an arm stroke holds at a second.
 */
function strokeRead(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanStroke.IArm,
  clock: motionHumanStroke.IClock,
): motionHumanReachTrajectory.Read {
  const stroke: IAutoMovieMotionHumanRepeat.IStroke = props.stroke;
  const share = (seconds: number): number =>
    motionHumanStroke.at(clock, seconds).swing;
  switch (stroke.type) {
    case "between": {
      const from: motionHumanReachTrajectory.Read = props.reader(stroke.from);
      const to: motionHumanReachTrajectory.Read = props.reader(stroke.to);
      return (posture, seconds) =>
        motionHumanReachTrajectory.blend(
          from(posture, seconds),
          to(posture, seconds),
          share(seconds),
        );
    }
    case "slide": {
      const effector: IAutoMovieMotionHumanEffector = needed(props, stroke);
      const along: IAutoMovieVector3 =
        stroke.along === "line"
          ? line(context, effector, stroke.goal, props.at)
          : AutoMovieEngineVector3.normalize(stroke.along);
      const from: motionHumanReachTrajectory.Read = props.reader({
        effector,
        target: stroke.goal,
      });
      const to: motionHumanReachTrajectory.Read = props.reader({
        effector,
        target: {
          type: "offset",
          of: stroke.goal,
          transform: {
            position: AutoMovieEngineVector3.scale(along, stroke.travel),
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
      });
      return (posture, seconds) =>
        motionHumanReachTrajectory.blend(
          from(posture, seconds),
          to(posture, seconds),
          share(seconds),
        );
    }
    case "pivot": {
      const effector: IAutoMovieMotionHumanEffector = handed(
        needed(props, stroke),
        stroke,
      );
      const side: AutoMovieHumanSide = sideOf(context, effector);
      const landing: motionHumanReachTrajectory.Read = props.reader({
        effector,
        target: stroke.goal,
      });
      return (posture, seconds) => {
        const goal: IAutoMovieHumanLimbGoal = landing(posture, seconds);
        const angle: number = stroke.angle * share(seconds);
        if (angle === 0) return goal;
        const pivot: IAutoMovieVector3 =
          stroke.about === "wrist"
            ? goal.point
            : elbow(context, posture, side, goal);
        const face: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
          context,
          { target: stroke.goal, seconds },
        );
        const normal: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(face.rotation, {
            x: 0,
            y: 1,
            z: 0,
          });
        // Turning about r × n lifts the face off the goal along its normal.
        const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(face.position, pivot),
            normal,
          ),
        );
        return turned(goal, pivot, axis, angle);
      };
    }
    case "twist": {
      const effector: IAutoMovieMotionHumanEffector = handed(
        needed(props, stroke),
        stroke,
      );
      const base: motionHumanReachTrajectory.Read =
        props.base ?? entry(context, sideOf(context, effector));
      const site: ILocal = local(context, effector, props.at);
      return (posture, seconds) => {
        const goal: IAutoMovieHumanLimbGoal = base(posture, seconds);
        const angle: number = stroke.angle * share(seconds);
        if (angle === 0) return goal;
        const placed: IAutoMovieRigidTransform = carried(goal, site);
        return turned(
          goal,
          placed.position,
          AutoMovieEngineQuaternion.rotateVector(placed.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }),
          angle,
        );
      };
    }
    case "aim": {
      const effector: IAutoMovieMotionHumanEffector = handed(
        needed(props, stroke),
        stroke,
      );
      const base: motionHumanReachTrajectory.Read =
        props.base ?? entry(context, sideOf(context, effector));
      const point: ILocal = local(context, effector, props.at);
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        stroke.axis,
      );
      if (stroke.mode === "centered") {
        if (!(stroke.span > 0 && stroke.span < 180))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "stroke.span",
            value: stroke.span,
            reason: "a centered sweep spans less than a half turn",
            fix: "give a span between 0 and 180 degrees",
          });
        const fixed: IAutoMovieHumanLimbGoal | undefined =
          props.base === undefined && stroke.target.type === "world"
            ? aim(
                base(context.entry.posture, props.at),
                point,
                axis,
                stroke.target.transform.position,
              )
            : undefined;
        return (posture, seconds) => {
          const center: IAutoMovieHumanLimbGoal =
            fixed ??
            aim(
              base(posture, seconds),
              point,
              axis,
              AutoMovieMotionHumanFrame.at(context, {
                target: stroke.target,
                seconds,
                before: () => posture,
              }).position,
            );
          const cycle: motionHumanStroke.IAt = motionHumanStroke.at(
            clock,
            seconds,
          );
          const u: number = cycle.share;
          // Fixed periods join a sine's velocities at the centre. Varied
          // periods settle there so the adjacent cycles join without a jump.
          const yaw: number = stroke.vary
            ? u < 0.5
              ? motionHumanStroke.swing(2 * u)
              : -motionHumanStroke.swing(2 * u - 1)
            : Math.sin(2 * Math.PI * u);
          return turned(
            center,
            center.point,
            { x: 0, y: 1, z: 0 },
            (stroke.span / 2) * clock.amplitudes[cycle.cycle]! * yaw,
          );
        };
      }
      return (posture, seconds) => {
        const goal: IAutoMovieHumanLimbGoal = base(posture, seconds);
        const aimed = (
          target: IAutoMovieMotionFrameTarget,
        ): IAutoMovieHumanLimbGoal =>
          aim(
            goal,
            point,
            axis,
            AutoMovieMotionHumanFrame.at(context, { target, seconds }).position,
          );
        return motionHumanReachTrajectory.blend(
          aimed(stroke.between[0]),
          aimed(stroke.between[1]),
          share(seconds),
        );
      };
    }
    case "trace": {
      // Each cycle runs the closed path once, from its first point back to
      // it, on the trace owner's minimum-jerk path and time-optimal timing
      // stretched over the cycle, scaled about the first point by the
      // cycle's amplitude.
      const closed: IAutoMovieVector3[] = traceLoop(context, stroke);
      const first: IAutoMovieVector3 = closed[0]!;
      const timed: HumanTracePath.ITimed = traceTimed(
        context,
        closed,
        props.uses,
      );
      const nominal: number = (props.until - props.at) / props.count;
      if (nominal < timed.duration)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "until",
          value: props.until,
          feasible: {
            kind: "range",
            minimum: props.at + props.count * timed.duration,
            maximum: null,
            unit: "s",
          },
          reason: `each cycle traces the path in ${nominal.toFixed(3)} s, and the hand's rate limits need ${timed.duration.toFixed(3)} s`,
          fix: "lengthen the window, make fewer cycles, or shorten the path",
        });
      const start: motionHumanReachTrajectory.Read = props.reader({
        effector: handed(stroke.effector, stroke),
        target: {
          type: "offset",
          of: stroke.frame,
          transform: {
            position: first,
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
      });
      return (posture, seconds) => {
        const goal: IAutoMovieHumanLimbGoal = start(posture, seconds);
        const at: motionHumanStroke.IAt = motionHumanStroke.at(clock, seconds);
        if (at.share <= 0 || at.share >= 1) return goal;
        const local: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(
            timed.at(at.share * timed.duration),
            first,
          ),
          clock.amplitudes[at.cycle]!,
        );
        const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
          context,
          { target: stroke.frame, seconds, before: () => posture },
        );
        const delta: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          local,
        );
        return {
          ...goal,
          point: AutoMovieEngineVector3.add(goal.point, delta),
          bend: AutoMovieEngineVector3.add(goal.bend, delta),
          ...(goal.contact === undefined
            ? {}
            : { contact: AutoMovieEngineVector3.add(goal.contact, delta) }),
        };
      };
    }
    case "meeting": {
      // The joined contact pumps along world up on the clock every role
      // shares (`shared`), so the partners' hands stay together.
      const effector: IAutoMovieMotionHumanEffector = handed(
        needed(props, stroke),
        stroke,
      );
      const contact: motionHumanReachTrajectory.Read = props.reader({
        effector,
        target: {
          type: "world",
          transform: motionHumanStroke.meetingFrame(context, stroke),
        },
      });
      return (posture, seconds) => {
        const goal: IAutoMovieHumanLimbGoal = contact(posture, seconds);
        const lift: IAutoMovieVector3 = {
          x: 0,
          y: stroke.amplitude * share(seconds),
          z: 0,
        };
        return {
          ...goal,
          point: AutoMovieEngineVector3.add(goal.point, lift),
          bend: AutoMovieEngineVector3.add(goal.bend, lift),
          ...(goal.contact === undefined
            ? {}
            : { contact: AutoMovieEngineVector3.add(goal.contact, lift) }),
        };
      };
    }
    case "joint":
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "stroke",
        value: stroke.type,
        reason:
          "a joint stroke swings clinical angles, which no limb goal states",
        fix: "repeat it with AutoMovieMotionHumanRepeat.of, not as a reach stage",
      });
  }
}

/*
 * A trace stroke's path in its frame, closed: its first point repeated at its
 * end unless the path already returns there (a circle does).
 */
function traceLoop(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanRepeatTrace,
): IAutoMovieVector3[] {
  const laid: IAutoMovieVector3[] = HumanTracePath.layout(
    context,
    stroke.path,
    stroke.frame,
  );
  return AutoMovieEngineVector3.distance(laid.at(-1)!, laid[0]!) === 0
    ? laid
    : [...laid, { ...laid[0]! }];
}

/*
 * A closed path timed time-optimally under the hand's rate limits (the
 * defaults keys `trace.velocity`, `trace.acceleration` and `contact.touch`,
 * as `AutoMovieMotionHumanTrace` reads them), their uses reported.
 */
function traceTimed(
  context: IAutoMovieMotionHumanActionContext,
  closed: readonly IAutoMovieVector3[],
  uses: IAutoMovieMotionHumanDefault.IUse[] = [],
): HumanTracePath.ITimed {
  return HumanTracePath.time(
    closed,
    motionHumanTrace.limits(context, uses),
    motionHumanTrace.defaulted(context, "contact.touch", uses),
  );
}

/*
 * A point fixed on the hand: its frame in the end joint's frame of a limb
 * goal.
 */
interface ILocal {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

/*
 * The point a stroke moves, refused when neither the stroke stage nor the
 * command names one.
 */
function needed(
  props: Pick<motionHumanStroke.IArm, "effector">,
  stroke: IAutoMovieMotionHumanRepeat.IStroke,
): IAutoMovieMotionHumanEffector {
  const effector: IAutoMovieMotionHumanEffector | undefined =
    "effector" in stroke && stroke.effector !== undefined
      ? stroke.effector
      : props.effector;
  if (effector === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "effector",
      value: stroke.type,
      reason: `a ${stroke.type} stroke needs the point that strokes`,
      fix: "name the effector on the stroke stage or the command",
    });
  return effector;
}

/*
 * The arm an effector belongs to: a hand's own, or the hand holding a held
 * prop at the entry.
 */
function sideOf(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
): AutoMovieHumanSide {
  if (effector.type === "hand" || effector.type === "foot")
    return effector.side;
  if (effector.type === "held") {
    if (context.entry.holds.left === effector.prop) return "left";
    if (context.entry.holds.right === effector.prop) return "right";
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "effector.prop",
      value: effector.prop,
      reason: `no hand holds ${effector.prop} as the stroke begins`,
      fix: "take hold of the prop before the stroke",
    });
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "effector",
    value: effector.type,
    reason: `a stroke moves a hand, a held prop or a foot, not a ${effector.type}`,
    fix: "stroke with a hand surface, a held prop's point or a foot",
  });
}

/*
 * The point a stroke turns or traces, refused for a foot: a pivot, a twist,
 * an aim, a trace and a meeting stroke move a hand or what it holds; a foot
 * strokes only between two goals or along a slide.
 */
function handed(
  effector: IAutoMovieMotionHumanEffector,
  stroke: IAutoMovieMotionHumanRepeat.IStroke,
): IAutoMovieMotionHumanEffector {
  if (effector.type === "foot")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "effector",
      value: effector.type,
      reason: `a ${stroke.type} stroke moves a hand or what it holds, not a foot`,
      fix: "stroke a foot between two goals or along a slide",
    });
  return effector;
}

/*
 * An effector's frame target: a held prop's site as an offset on the held
 * prop, a hand surface's socket.
 */
function framed(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionFrameTarget {
  if (effector.type === "held") {
    if (effector.site === undefined)
      return { type: "held", prop: effector.prop };
    const prop: IAutoMovieMotionHumanPropReader["prop"] = context.prop(
      effector.prop,
    ).prop;
    const name: string = effector.site;
    if (
      prop.points[name] === undefined &&
      prop.affordances?.some(
        (a: IAutoMovieAffordance): boolean => a.id === name,
      ) !== true
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "effector.site",
        value: name,
        reason: `${effector.prop} has no site ${name} to stroke with`,
        fix: "name a site the prop declares",
      });
    // The site and the prop's own frame where the prop is as the act starts,
    // read through the frame reader that resolves points and affordances
    // alike.
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: { type: "root", entity: effector.prop }, seconds: 0 },
    );
    const site: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      {
        target: { type: "site", entity: effector.prop, site: name },
        seconds: 0,
      },
    );
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      frame.rotation,
    );
    return {
      type: "offset",
      of: { type: "held", prop: effector.prop },
      transform: {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(site.position, frame.position),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, site.rotation),
      },
    };
  }
  const side: AutoMovieHumanSide = sideOf(context, effector);
  const Side: "Left" | "Right" = side === "left" ? "Left" : "Right";
  if (effector.type === "foot")
    return { type: "site", site: `${effector.point ?? "sole"}${Side}` };
  return { type: "site", site: `palm${Side}` };
}

/*
 * A held tool's grip-to-face line at a second, a unit vector in the stroke
 * goal's frame: from the holding hand's grip socket to the effector.
 */
function line(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
  goal: IAutoMovieMotionFrameTarget,
  seconds: number,
): IAutoMovieVector3 {
  if (effector.type !== "held")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stroke.along",
      value: "line",
      reason: "only a held tool has a grip-to-face line to slide along",
      fix: "give the slide's direction as a vector in the goal's frame",
    });
  const side: AutoMovieHumanSide = sideOf(context, effector);
  const grip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "site", site: `grip${side === "left" ? "Left" : "Right"}` },
    seconds,
  }).position;
  const face: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: framed(context, effector),
    seconds,
  }).position;
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target: goal,
      seconds,
    },
  );
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(face, grip),
    ),
  );
}

/*
 * The hand's goal on the entry pose: its end joint, turn and middle joint.
 */
function entry(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): motionHumanReachTrajectory.Read {
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    context.body,
    context.entry.pose,
  );
  const hand: IAutoMovieResolvedBone = bones.get(`${side}Hand`)!;
  const goal: IAutoMovieHumanLimbGoal = {
    point: hand.worldPosition,
    rotation: hand.worldRotation,
    bend: bones.get(`${side}LowerArm`)!.worldPosition,
  };
  return () => goal;
}

/*
 * An effector's frame in its hand bone's frame, as the body shows them as the
 * stroke opens: rigid on the hand, so a limb goal's end joint carries it.
 */
function local(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
  seconds: number,
): ILocal {
  const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: `${sideOf(context, effector)}Hand` },
    seconds,
  });
  const point: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target: framed(context, effector),
      seconds,
    },
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point.position, hand.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, point.rotation),
  };
}

/*
 * A frame fixed on the hand carried by a limb goal's end joint.
 */
function carried(
  goal: IAutoMovieHumanLimbGoal,
  site: ILocal,
): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion =
    goal.rotation ?? AutoMovieEngineQuaternion.identity();
  return {
    position: AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(rotation, site.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(rotation, site.rotation),
  };
}

/*
 * A limb goal turned rigidly about a world point and axis by degrees.
 */
function turned(
  goal: IAutoMovieHumanLimbGoal,
  pivot: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  degrees: number,
): IAutoMovieHumanLimbGoal {
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    axis,
    degrees,
  );
  const about = (p: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(p, pivot),
      ),
    );
  return {
    ...goal,
    point: about(goal.point),
    bend: about(goal.bend),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        turn,
        goal.rotation ?? AutoMovieEngineQuaternion.identity(),
      ),
    ),
  };
}

/*
 * A limb goal turned about its end joint so an axis of the effector points
 * from the effector at a target. The effector moves as the hand turns, so the
 * turn is refined from where it lands, a contraction that settles to a
 * nanometre in a few rounds for a target farther than the hand is long.
 */
function aim(
  goal: IAutoMovieHumanLimbGoal,
  point: ILocal,
  axis: IAutoMovieVector3,
  target: IAutoMovieVector3,
): IAutoMovieHumanLimbGoal {
  let aimed: IAutoMovieHumanLimbGoal = goal;
  for (let round: number = 0; round < AIM_ROUNDS; ++round) {
    const placed: IAutoMovieRigidTransform = carried(aimed, point);
    const now: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      placed.rotation,
      axis,
    );
    const want: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(target, placed.position),
    );
    const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(now, want);
    const sine: number = AutoMovieEngineVector3.length(cross);
    const cosine: number = AutoMovieEngineVector3.dot(now, want);
    const angle: number = (Math.atan2(sine, cosine) * 180) / Math.PI;
    if (sine < 1e-12) break;
    aimed = turned(
      aimed,
      aimed.point,
      AutoMovieEngineVector3.scale(cross, 1 / sine),
      angle,
    );
  }
  return aimed;
}

/*
 * The rounds an aim is refined in at most.
 */
const AIM_ROUNDS: number = 8;

/*
 * The elbow of an arm placed on a goal over a posture: where the posture's
 * resolution puts the forearm's joint with that goal.
 */
function elbow(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieVector3 {
  // Only the forearm's joint is resolved exactly (`humanFrameScope.posed`).
  const bone: AutoMovieHumanoidBone = `${side}LowerArm`;
  return humanFrameScope
    .posed(
      context.body,
      { ...posture, limbs: { ...posture.limbs, [`${side}Arm`]: goal } },
      new Set([bone]),
    )
    .get(bone)!.worldPosition;
}
