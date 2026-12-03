import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import { prepareHumanReachTrajectoryBlend } from "./prepareHumanReachTrajectoryBlend";
import type { IHumanStrokeClock } from "./IHumanStrokeClock";
import type { IHumanStrokeAt } from "./IHumanStrokeAt";
import type { IHumanStrokeArm } from "./IHumanStrokeArm";
import type { IHumanStrokeStroked } from "./IHumanStrokeStroked";
import { prepareHumanStrokeAt } from "./prepareHumanStrokeAt";
import { humanStrokeClock } from "./humanStrokeClock";
import { humanStrokeDecisive } from "./humanStrokeDecisive";
import { humanStrokeFramed } from "./humanStrokeFramed";
import { humanStrokeMeetingFrame } from "./humanStrokeMeetingFrame";
import { humanStrokeNeeded } from "./humanStrokeNeeded";
import { humanStrokeShared } from "./humanStrokeShared";
import { humanStrokeSideOf } from "./humanStrokeSideOf";
import { prepareHumanStrokeSwing } from "./prepareHumanStrokeSwing";
import { humanStrokeTraceLoop } from "./humanStrokeTraceLoop";
import { humanTraceSurfaces } from "./humanTraceSurfaces";
import {
  type IHumanStrokeTraceTimed,
  prepareHumanStrokeTraceTimed,
} from "./humanStrokeTraceTimed";

/*
 * An arm's stroke as one trajectory hold. Refuses with `parameter` (axis
 * `effector`) for a pivot, slide, twist or aim with no point to stroke, and
 * as the clock refuses.
 */
export function humanStrokeArm(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanStrokeArm,
): IHumanStrokeStroked & { stops: readonly number[] } {
  const timing: IHumanStrokeClock =
    props.stroke.type === "meeting" ||
    (props.stroke.type === "aim" &&
      props.stroke.mode === "centered" &&
      !props.stroke.vary)
      ? humanStrokeShared(props)
      : humanStrokeClock(context, props);
  const { read, uses, rests }: IStrokeRead = prepareStrokeRead(
    context,
    props,
    timing,
  );
  const events: IHumanStrokeStroked["events"] =
    props.events === undefined
      ? []
      : humanStrokeDecisive(props.stroke, timing).map(
          (time: number, n: number) => ({
            name: `${props.events}${n + 1}`,
            time,
          }),
        );
  return {
    hold: { start: props.start, end: props.end, read },
    clock: timing,
    stops: humanStrokeStops(timing, rests),
    events,
    variations: timing.variations,
    uses,
  };
}

/*
 * Cycle boundaries and the seconds they rest at inside a cycle. The
 * back-and-forth swing also rests at its turn.
 */
export function humanStrokeStops(
  clock: IHumanStrokeClock,
  rests: readonly number[] = [0.5],
): number[] {
  return clock.bounds.flatMap((start: number, i: number): number[] => {
    const end: number | undefined = clock.bounds[i + 1];
    return end === undefined
      ? [start]
      : [
          start,
          ...rests.map((u: number): number => start + (end - start) * u),
        ];
  });
}

/*
 * The limb goal an arm stroke holds at a second, and the defaults it read.
 */
interface IStrokeRead {
  read: HumanReachTrajectoryRead;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
  rests?: readonly number[];
}

/*
 * Prepare the limb goal an arm stroke holds at a second.
 */
function prepareStrokeRead(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanStrokeArm,
  clock: IHumanStrokeClock,
): IStrokeRead {
  const stroke: IAutoMovieMotionHumanRepeat.IStroke = props.stroke;
  const cycle: (t: number) => IHumanStrokeAt = prepareHumanStrokeAt(clock);
  const blend: ReturnType<typeof prepareHumanReachTrajectoryBlend> =
    prepareHumanReachTrajectoryBlend();
  function still(read: HumanReachTrajectoryRead): IStrokeRead {
    return { read, uses: [] };
  }
  switch (stroke.type) {
    case "between": {
      const from: HumanReachTrajectoryRead = props.reader(stroke.from);
      const to: HumanReachTrajectoryRead = props.reader(stroke.to);
      return still((posture, t) =>
        blend(from(posture, t), to(posture, t), cycle(t).swing),
      );
    }
    case "slide": {
      const effector: IAutoMovieMotionHumanEffector = humanStrokeNeeded(
        props,
        stroke,
      );
      const along: IAutoMovieVector3 =
        stroke.along === "line"
          ? line(context, effector, stroke.goal, props.start)
          : AutoMovieEngineVector3.normalize(stroke.along);
      const from: HumanReachTrajectoryRead = props.reader({
        effector,
        target: stroke.goal,
      });
      const to: HumanReachTrajectoryRead = props.reader({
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
      return still((posture, t) =>
        blend(from(posture, t), to(posture, t), cycle(t).swing),
      );
    }
    case "pivot": {
      const effector: IAutoMovieMotionHumanEffector = handed(
        humanStrokeNeeded(props, stroke),
        stroke,
      );
      const side: AutoMovieHumanSide = humanStrokeSideOf(context, effector);
      const landing: HumanReachTrajectoryRead = props.reader({
        effector,
        target: stroke.goal,
      });
      const elbow: ReturnType<typeof prepareElbow> | undefined =
        stroke.about === "wrist" ? undefined : prepareElbow(context, side);
      const faceAt: (t: number) => IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: stroke.goal });
      return still((posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = landing(posture, t);
        const angle: number = stroke.angle * cycle(t).swing;
        if (angle === 0) return goal;
        const pivot: IAutoMovieVector3 =
          elbow === undefined ? goal.point : elbow(posture, goal);
        const face: IAutoMovieRigidTransform = faceAt(t);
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
        return turned(
          goal,
          pivot,
          AutoMovieEngineQuaternion.prepareAxisAngle(axis)(angle),
        );
      });
    }
    case "twist": {
      const effector: IAutoMovieMotionHumanEffector = handed(
        humanStrokeNeeded(props, stroke),
        stroke,
      );
      const base: HumanReachTrajectoryRead =
        props.base ?? entry(context, humanStrokeSideOf(context, effector));
      const carried: (goal: IAutoMovieHumanLimbGoal) => IAutoMovieRigidTransform =
        prepareCarried(local(context, effector, props.start));
      return still((posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = base(posture, t);
        const angle: number = stroke.angle * cycle(t).swing;
        if (angle === 0) return goal;
        const placed: IAutoMovieRigidTransform = carried(goal);
        return turned(
          goal,
          placed.position,
          AutoMovieEngineQuaternion.prepareAxisAngle(
            AutoMovieEngineQuaternion.rotateVector(placed.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }),
          )(angle),
        );
      });
    }
    case "aim": {
      const effector: IAutoMovieMotionHumanEffector = handed(
        humanStrokeNeeded(props, stroke),
        stroke,
      );
      const base: HumanReachTrajectoryRead =
        props.base ?? entry(context, humanStrokeSideOf(context, effector));
      const point: ILocal = local(context, effector, props.start);
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        stroke.axis,
      );
      const aim: ReturnType<typeof prepareAim> = prepareAim(point, axis);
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
                base(context.entry.posture, props.start),
                stroke.target.transform.position,
              )
            : undefined;
        const centred: HumanReachTrajectoryRead =
          fixed === undefined
            ? prepareCentred(context, stroke.target, base, aim)
            : () => fixed;
        const up: (degrees: number) => IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
        const half: number = stroke.span / 2;
        const swing: (ratio: number) => number = prepareHumanStrokeSwing();
        return still((posture, t) => {
          const center: IAutoMovieHumanLimbGoal = centred(posture, t);
          const { ratio, amplitude }: IHumanStrokeAt = cycle(t);
          // Fixed periods join a sine's velocities at the centre. Varied
          // periods settle there so the adjacent cycles join without a jump.
          const yaw: number = stroke.vary
            ? ratio < 0.5
              ? swing(2 * ratio)
              : -swing(2 * ratio - 1)
            : Math.sin(2 * Math.PI * ratio);
          return turned(center, center.point, up(half * amplitude * yaw));
        });
      }
      const [fromTarget, toTarget] = stroke.between;
      const fromAt: (t: number) => IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: fromTarget });
      const toAt: (t: number) => IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: toTarget });
      return still((posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = base(posture, t);
        return blend(
          aim(goal, fromAt(t).position),
          aim(goal, toAt(t).position),
          cycle(t).swing,
        );
      });
    }
    case "trace": {
      // Each cycle runs the closed path once, from its first point back to
      // it, on the trace owner's minimum-jerk path and time-optimal timing
      // stretched over the cycle, scaled about the first point by the
      // cycle's amplitude.
      const closed: IAutoMovieVector3[] = humanStrokeTraceLoop(context, stroke);
      const first: IAutoMovieVector3 = closed[0]!;
      const { timed, uses }: IHumanStrokeTraceTimed =
        prepareHumanStrokeTraceTimed(context)(closed);
      const nominal: number = (props.end - props.start) / props.count;
      if (nominal < timed.end)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "until",
          value: props.end,
          feasible: {
            kind: "range",
            minimum: props.start + props.count * timed.end,
            maximum: null,
            unit: "s",
          },
          reason: `each cycle traces the path in ${nominal.toFixed(3)} s, and the hand's rate limits need ${timed.end.toFixed(3)} s`,
          fix: "lengthen the window, make fewer cycles, or shorten the path",
        });
      const start: HumanReachTrajectoryRead = props.reader({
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
      const frame: BeneathFrame = prepareBeneathFrame(context, stroke.frame);
      const read: HumanReachTrajectoryRead = (posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = start(posture, t);
        const at: IHumanStrokeAt = cycle(t);
        if (at.ratio <= 0 || at.ratio >= 1) return goal;
        const local: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(
            timed.at(at.ratio * timed.end),
            first,
          ),
          at.amplitude,
        );
        const delta: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          frame(posture, t).rotation,
          local,
        );
        return moved(goal, delta);
      };
      const rests: number[] = humanTraceSurfaces.stops(timed.surfaces, 0, timed.end)
        .slice(1, -1)
        .map((time: number): number => time / timed.end);
      return { read, uses, rests };
    }
    case "meeting": {
      // The joined contact pumps along world up on the clock every role
      // shares (`shared`), so the partners' hands stay together.
      const effector: IAutoMovieMotionHumanEffector = handed(
        humanStrokeNeeded(props, stroke),
        stroke,
      );
      const contact: HumanReachTrajectoryRead = props.reader({
        effector,
        target: {
          type: "world",
          transform: humanStrokeMeetingFrame(context, stroke),
        },
      });
      return still((posture, t) => {
        const goal: IAutoMovieHumanLimbGoal = contact(posture, t);
        return moved(goal, {
          x: 0,
          y: stroke.amplitude * cycle(t).swing,
          z: 0,
        });
      });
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
 * A limb goal moved by a step. Its contact is an offset in the end bone.
 */
function moved(
  goal: IAutoMovieHumanLimbGoal,
  step: IAutoMovieVector3,
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: AutoMovieEngineVector3.add(goal.point, step),
    bend: AutoMovieEngineVector3.add(goal.bend, step),
  };
}

/*
 * A frame at a second on the posture so far there.
 */
type BeneathFrame = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieRigidTransform;

/*
 * Prepare a target's frame on the posture so far; what cannot be read is
 * refused where it is read.
 */
function prepareBeneathFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): BeneathFrame {
  if (target.type === "world") return () => target.transform;
  try {
    const frame: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(
      context,
      target,
    );
    return (posture, t) => frame(() => posture).at(t);
  } catch (refusal: unknown) {
    return (): never => {
      throw refusal;
    };
  }
}

/*
 * Prepare a centered sweep's goal, aimed at a target that moves.
 */
function prepareCentred(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  base: HumanReachTrajectoryRead,
  aim: ReturnType<typeof prepareAim>,
): HumanReachTrajectoryRead {
  const frame: BeneathFrame = prepareBeneathFrame(context, target);
  return (posture, t) => {
    const goal: IAutoMovieHumanLimbGoal = base(posture, t);
    return aim(goal, frame(posture, t).position);
  };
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
 * A held tool's grip-to-face line at a second, a unit vector in the stroke
 * goal's frame: from the holding hand's grip socket to the effector.
 */
function line(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
  goal: IAutoMovieMotionFrameTarget,
  t: number,
): IAutoMovieVector3 {
  if (effector.type !== "held")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stroke.along",
      value: "line",
      reason: "only a held tool has a grip-to-face line to slide along",
      fix: "give the slide's direction as a vector in the goal's frame",
    });
  const side: AutoMovieHumanSide = humanStrokeSideOf(context, effector);
  const grip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: side === "left" ? "gripLeft" : "gripRight" },
  })(t).position;
  const face: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: humanStrokeFramed(context, effector),
  })(t).position;
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: goal },
  )(t);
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
): HumanReachTrajectoryRead {
  const left: boolean = side === "left";
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    context.entry.pose,
  );
  const hand: IAutoMovieResolvedBone =
    bones[
      left
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand
    ]!;
  const goal: IAutoMovieHumanLimbGoal = {
    point: hand.worldPosition,
    rotation: hand.worldRotation,
    bend: bones[
      left
        ? AutoMovieEngineBoneIndex.leftLowerArm
        : AutoMovieEngineBoneIndex.rightLowerArm
    ]!.worldPosition,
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
  t: number,
): ILocal {
  const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: {
        type: "link",
        link:
          humanStrokeSideOf(context, effector) === "left"
            ? "leftHand"
            : "rightHand",
      },
    },
  )(t);
  const point: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: humanStrokeFramed(context, effector) },
  )(t);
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
function prepareCarried(
  site: ILocal,
): (goal: IAutoMovieHumanLimbGoal) => IAutoMovieRigidTransform {
  return (goal: IAutoMovieHumanLimbGoal): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion =
      goal.rotation ?? AutoMovieEngineQuaternion.identity();
    return {
      position: AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(rotation, site.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(rotation, site.rotation),
    };
  };
}

/*
 * A limb goal turned rigidly about a world point.
 */
function turned(
  goal: IAutoMovieHumanLimbGoal,
  pivot: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): IAutoMovieHumanLimbGoal {
  function about(p: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(p, pivot),
      ),
    );
  }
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
function prepareAim(
  point: ILocal,
  axis: IAutoMovieVector3,
): (
  goal: IAutoMovieHumanLimbGoal,
  target: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const carried: (goal: IAutoMovieHumanLimbGoal) => IAutoMovieRigidTransform =
    prepareCarried(point);
  return (
    goal: IAutoMovieHumanLimbGoal,
    target: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    let aimed: IAutoMovieHumanLimbGoal = goal;
    for (let round: number = 0; round < AIM_ROUNDS; ++round) {
      const placed: IAutoMovieRigidTransform = carried(aimed);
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
        AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.scale(cross, 1 / sine),
        )(angle),
      );
    }
    return aimed;
  };
}

/*
 * The rounds an aim is refined in at most.
 */
const AIM_ROUNDS: number = 8;

/*
 * The elbow of an arm placed on a goal over a posture: where the posture's
 * resolution puts the forearm's joint with that goal.
 */
function prepareElbow(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieHumanLimbGoal,
) => IAutoMovieVector3 {
  // Only the forearm's joint is resolved exactly
  // (`humanFrameScope.preparePosed`).
  const left: boolean = side === "left";
  const bone: AutoMovieHumanoidBone = left ? "leftLowerArm" : "rightLowerArm";
  const index: number = AutoMovieEngineBoneIndex[bone];
  const posed: ReturnType<typeof humanFrameScope.preparePosed> =
    humanFrameScope.preparePosed(context.body, [bone]);
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieVector3 =>
    posed({
      ...posture,
      limbs: left
        ? { ...posture.limbs, leftArm: goal }
        : { ...posture.limbs, rightArm: goal },
    })[index]!.worldPosition;
}
