import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieAffordance, IAutoMovieMotionClock, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanArmTarget, IAutoMovieMotionHumanHand, IAutoMovieMotionHumanOperate, IAutoMovieMotionHumanOperateDrive, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanStrikingHeld, IAutoMovieMotionHumanTarget, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanArmTargetTarget } from "../../arm-targeting/prepareHumanArmTargetTarget";
import { prepareMotionClock } from "../../floor-support/kneeling/prepareMotionClock";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import {
  prepareHumanHandMovingTarget,
} from "../../hand-kinematics/prepareHumanHandMovingTarget";
import {
  prepareHumanHandTargetFrame,
} from "../../hand-kinematics/prepareHumanHandTargetFrame";
import { prepareMoving as operateInsertPrepareMoving } from "../../striking-held/operate-insert/prepareMoving";
import { prepare as operateStatePrepare } from "./operate-state/prepare";
import type { Bend as OperateHandBend } from "./operate-hand/Bend";
import { bend as operateHandBend } from "./operate-hand-2/bend";

/**
 * Prepare an operation's original hand geometry for its actual arm targets and
 * the lean's wrist-only reach observations.
 * Parameter context: The unchanged operation, canonical body and actual film start.
 * Parameter props: The fixed initial place, optional actual
 * articulation/hinge/tool, and original stroke clock.
 * Returns: Full current arm targets and world-metre wrist points from the
 * actual posture and stroke progress, an articulated part read at the
 * action-relative second given, else at the progress's stroke time.
 */
export function operateHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  props: IOperateHandProps,
): IOperateHandResult {
  const mechanism: IAutoMovieMotionHumanOperate.IMechanism =
    context.params.kind;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  if (mechanism.kind === "insert") {
    const insertion: ReturnType<typeof operateInsertPrepareMoving> =
      operateInsertPrepareMoving(
        context,
        mechanism,
        props.inserted!,
        props.place,
      );
    return {
      target: insertion.target,
      wrist: (
        posture: IAutoMovieMotionHumanPosture,
        ratio: number,
      ): IAutoMovieVector3 => insertion.wrist(posture, ratio).point,
    };
  }
  const options: IAutoMovieMotionHumanTarget.IHand = {
    surface: mechanism.kind === "button" ? "indexTip" : "grip",
    shape: mechanism.kind === "button" ? "point" : "relaxed",
    curl: mechanism.kind === "button" ? 0 : 40,
  };
  // A rigid prop's part moves by the mechanism's own geometry, prepared once
  // for the plan; an articulated one is posed by the prop.
  const rigid: ReturnType<typeof operateStatePrepare> | undefined =
    props.part === undefined
      ? operateStatePrepare(mechanism, props.place, props.hinge)
      : undefined;
  // A knob on a crank's arm spins free on its pin as the arm carries it
  // round the axle, so the hand keeps its attitude and only orbits; a knob
  // turned in place rolls the hand with it.
  const part: IAutoMovieMotionHumanOperateDrive.IPart | undefined = props.part;
  const crank: boolean =
    part !== undefined &&
    (context.prop(part.prop).prop.affordances ?? []).some(
      (a: IAutoMovieAffordance): boolean =>
        a.id === part.articulation && a.kind === "crank",
    );
  const rolls: boolean = mechanism.kind === "knob" && !crank;
  const start: number = props.clock.time("strokeStart");
  const end: number = props.clock.time("strokeEnd");
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // The hand's turn a quarter about up, the side's way, read by every sample.
  const quarter: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    up,
  )(side === "left" ? -90 : 90);
  // The hand's target rows, the surface's offset read once.
  const emit: ReturnType<typeof prepareHumanArmTargetTarget> =
    prepareHumanArmTargetTarget(
      context.body,
      side,
      options.surface!,
      options.shape!,
    );

  // A ratio-only query retains the original adjacent-float inverse. The
  // displayed second may differ even at the same eased progress.
  const stroke: ReturnType<typeof prepareMotionClock> = prepareMotionClock(
    props.clock,
    "strokeStart",
    "strokeEnd",
  );
  function reached(ratio: number): number {
    let lo: number = start;
    let hi: number = end;
    if (ratio <= 0) return lo;
    if (ratio >= 1) return hi;
    for (;;) {
      const mid: number = (lo + hi) / 2;
      if (mid === lo || mid === hi) return mid;
      if (stroke.progress(mid) < ratio) lo = mid;
      else hi = mid;
    }
  }
  function frame(
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    t?: number,
  ): IOperateHandFrame {
    const now: ReturnType<ReturnType<typeof operateStatePrepare>> =
      props.part === undefined
        ? rigid!(ratio)
        : {
            // At an actual second the part is where it is then, so a reach to a
            // moving part intercepts it; a plan-time read takes its stroke time.
            ...props.part.place(ratio, context.offset + (t ?? reached(ratio))),
            roll:
              rolls && mechanism.kind === "knob"
                ? mechanism.turn * ratio
                : 0,
          };
    const ahead: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: posture.yaw,
    })({ x: 0, y: 0, z: 1 });

    // Handles on upright faces take the original overhand orientation;
    // the knob's centred roll acts before its actual elbow is selected.
    const upright: boolean =
      mechanism.kind !== "button" && Math.abs(now.normal.y) < props.upright;
    const spin: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(now.normal)(
        mechanism.kind !== "knob"
          ? 0
          : (upright ? (side === "left" ? 90 : -90) : 0) +
              (rolls ? mechanism.turn / 2 - now.roll : 0),
      );
    // A flat button's face has no tangent in the direction of world up.
    const flat: boolean = mechanism.kind === "button" && flatButton(now.normal);
    return {
      place: upright
        ? {
            point: now.point,
            normal: AutoMovieEngineQuaternion.rotateVector(spin, up),
          }
        : now,
      forward:
        mechanism.kind === "button"
          ? flat
            ? ahead
            : up
          : upright
            ? AutoMovieEngineQuaternion.rotateVector(
                spin,
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.normalize(
                    AutoMovieEngineVector3.cross(up, now.normal),
                  ),
                  side === "left" ? 1 : -1,
                ),
              )
            : mechanism.kind === "knob"
              ? AutoMovieEngineQuaternion.rotateVector(spin, ahead)
              : AutoMovieEngineQuaternion.rotateVector(quarter, ahead),
    };
  }
  if (
    rigid !== undefined &&
    (mechanism.kind === "button" || mechanism.kind === "slider")
  ) {
    const axis: IAutoMovieVector3 = rigid(0).normal;
    // The goal's point translates, while a facing button's or an upright
    // slider's hand orientation depends only on the rigid part.
    if (
      mechanism.kind === "button"
        ? !flatButton(axis)
        : Math.abs(axis.y) < props.upright
    ) {
      const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
      const fixed: IOperateHandFrame = frame(entry, 0);
      const contact: IAutoMovieMotionHumanTarget.IHand = {
        ...options,
        forward: fixed.forward,
      };
      const wrist: ReturnType<ReturnType<typeof prepareHumanHandTargetFrame>> =
        prepareHumanHandTargetFrame(
          context.body,
          side,
          fixed.place.normal,
          contact,
        )(entry);
      // The elbow's hint solved at the stroke's knots, not at every sample.
      const elbow: OperateHandBend = operateHandBend(
        context,
        side,
        (ratio: number) => {
          const placed: IAutoMovieMotionHumanHand.IWrist = wrist.place(
            rigid(ratio).point,
          );
          return { wrist: placed.point, rotation: placed.rotation };
        },
      );
      return {
        target: (posture, ratio) => {
          const point: IAutoMovieVector3 = rigid(ratio).point;
          return emit({
            point,
            rotation: wrist.rotation,
            bend: elbow(posture, ratio, wrist.place(point).point),
            ...(contact.curl === undefined ? {} : { curl: contact.curl }),
          });
        },
        wrist: (_posture, ratio) => wrist.place(rigid(ratio).point).point,
        linearWrist: {
          get origin(): IAutoMovieVector3 {
            return props.place.point;
          },
          get travel(): number | undefined {
            return mechanism.travel;
          },
        },
      };
    }
  }
  const hand: ReturnType<typeof prepareHumanHandMovingTarget> =
    prepareHumanHandMovingTarget(context.body, side, options);
  // The elbow's hint solved at the stroke's knots on the entry posture, the
  // part read at its stroke time, not at every sample.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const elbow: OperateHandBend = operateHandBend(
    context,
    side,
    (ratio: number) => {
      const current: ReturnType<typeof frame> = frame(entry, ratio);
      const turned: ReturnType<typeof hand.frame> = hand.frame(
        entry,
        current.place.normal,
        current.forward,
      );
      return {
        wrist: turned.place(current.place.point).point,
        rotation: turned.rotation,
      };
    },
  );
  return {
    target: (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      t?: number,
    ): IAutoMovieMotionHumanArmTarget.ITarget => {
      const current: ReturnType<typeof frame> = frame(posture, ratio, t);
      const turned: ReturnType<typeof hand.frame> = hand.frame(
        posture,
        current.place.normal,
        current.forward,
      );
      return emit({
        point: current.place.point,
        rotation: turned.rotation,
        bend: elbow(posture, ratio, turned.place(current.place.point).point),
        ...(options.curl === undefined ? {} : { curl: options.curl }),
      });
    },
    wrist: (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      t?: number,
    ): IAutoMovieVector3 => {
      const current: ReturnType<typeof frame> = frame(posture, ratio, t);
      return hand.wrist(posture, current.place, current.forward).point;
    },
  };
}

/** A flat button reads the actual heading for its forward direction. */
function flatButton(normal: IAutoMovieVector3): boolean {
  return Math.hypot(normal.x, normal.z) < 1e-9;
}

/**
 * The record of `IOperateHandFrame`'s site.
 */
type IOperateHandFrame = {
  place: IOperateHandFramePlace;
  forward: IAutoMovieVector3;
};

/**
 * The record of `IOperateHandFramePlace`'s site.
 */
type IOperateHandFramePlace = {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
};

/**
 * The record of `IOperateHandResult`'s site.
 */
type IOperateHandResult = {
  target: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    t?: number,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
  wrist: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    t?: number,
  ) => IAutoMovieVector3;
  linearWrist?: {
    readonly origin: IAutoMovieVector3;
    readonly travel: number | undefined;
  };
};

/**
 * The record of `IOperateHandProps`'s site.
 */
type IOperateHandProps = {
  clock: IAutoMovieMotionClock;
  place: ReturnType<ReturnType<IAutoMovieMotionHumanActionContext["prepareAim"]>>;
  part: IAutoMovieMotionHumanOperateDrive.IPart | undefined;
  hinge: IAutoMovieMotionHumanOperateDrive.IHinge | undefined;
  inserted: IAutoMovieMotionHumanStrikingHeld.ITool | undefined;
  upright: number;
};
