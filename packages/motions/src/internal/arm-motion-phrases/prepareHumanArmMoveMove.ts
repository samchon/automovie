import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { prepareHumanArmTargetPoint } from "../arm-targeting/prepareHumanArmTargetPoint";
import { prepareHumanHandFingers } from "../hand-kinematics/prepareHumanHandFingers";

/*
 * An arm moved between an origin and a target by a weight, and the three
 * windows of it a phrase is made of: the reach, the hold and the retract.
 *
 * The members are `AutoMovieMotionHumanArm`'s, which names them.
 */

/*
 * An arm moved between an origin and a target by a weight.
 * Parameter props: The movement.
 * Returns: The primitive, on the arm's and the hand's channels.
 */
export function prepareHumanArmMoveMove(
  props: Move,
): IAutoMovieMotionHumanPrimitive {
  const left: boolean = props.side === "left";
  const goal: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(props.body, props.side);
  const origin: ReturnType<typeof prepareHumanArmTargetPoint> =
    prepareHumanArmTargetPoint(props.origin);
  const resting: IAutoMovieQuaternion = props.origin.rotation;
  const fixed = props.fingerShape;
  const fingers: ReturnType<typeof prepareHumanHandFingers> | undefined =
    fixed === undefined
      ? undefined
      : prepareHumanHandFingers(props.side, fixed.shape, fixed.curl ?? 0);
  const bowed: ReturnType<typeof prepareBowed> = prepareBowed(
    props.side,
    props.curvature ?? 0,
  );
  function write(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    _before?: IAutoMovieMotionHumanPrimitive.Reader,
    projection?: IAutoMovieMotionHumanPosture.Projection,
    evaluation?: IAutoMovieMotionHumanEvaluation,
  ): IAutoMovieMotionHumanPosture {
    const target: IAutoMovieMotionHumanArmTarget.ITarget = props.target(
      posture,
      t,
      projection,
      evaluation,
    );
    const s: number = Math.min(1, Math.max(0, props.weight(t)));
    const placed: IAutoMovieMotionHumanArmTarget.ITarget =
      s >= 1
        ? target
        : {
            ...target,
            point: bowed(posture, origin(posture), target.point, s),
            rotation: AutoMovieEngineQuaternion.prepareSlerp(
              AutoMovieEngineQuaternion.multiply(
                humanFrameTurn(posture.yaw),
                resting,
              ),
              target.rotation,
            )(s),
          };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
      ...(fingers ??
        prepareHumanHandFingers(props.side, target.shape, target.curl ?? 0)
      )(
        props.shaped === undefined
          ? s
          : Math.min(1, Math.max(0, props.shaped(t))),
        posture.joints,
      ),
    };
    const limb: IAutoMovieHumanLimbGoal = goal(placed);
    return {
      ...posture,
      joints,
      limbs: left
        ? { ...posture.limbs, leftArm: limb }
        : { ...posture.limbs, rightArm: limb },
    };
  }
  return {
    channels: left ? ["leftArm", "leftHand"] : ["rightArm", "rightHand"],
    start: props.start,
    end: props.end,
    write,
  };
}

/*
 * A point of a path from one point to another that bows out to the arm's own
 * side: the straight path's point plus a sideways deviation that is greatest
 * at the middle and none at both ends (EMOTE's indirect Space). The side is
 * the performer's left for the left arm and right for the right, less its
 * part along the path; a path that runs sideways bows up.
 */
function prepareBowed(
  side: AutoMovieHumanSide,
  curvature: number,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "yaw">,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  ratio: number,
) => IAutoMovieVector3 {
  const beside: IAutoMovieVector3 = {
    x: side === "left" ? 1 : -1,
    y: 0,
    z: 0,
  };
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw">,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    ratio: number,
  ): IAutoMovieVector3 => {
    const straight: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      from,
      to,
    )(ratio);
    const path: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
    const length: number = AutoMovieEngineVector3.length(path);
    if (curvature === 0 || length < 1e-9) return straight;
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      path,
      1 / length,
    );
    const outward: IAutoMovieVector3 = across(
      prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(beside),
      along,
    );
    const direction: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(outward) > 0.1
        ? outward
        : across({ x: 0, y: 1, z: 0 }, along);
    return AutoMovieEngineVector3.add(
      straight,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(direction),
        curvature * length * Math.sin(Math.PI * ratio),
      ),
    );
  };
}

/*
 * An axis less its part along a direction.
 */
function across(
  axis: IAutoMovieVector3,
  along: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    axis,
    AutoMovieEngineVector3.scale(
      along,
      AutoMovieEngineVector3.dot(axis, along),
    ),
  );
}

/*
 * A move whose fingers may be shaped on a clock of their own.
 */
type Move = IAutoMovieMotionHumanArmTarget.IMove & {
  /** Fixed finger shape supplied when the target only animates placement. */
  fingerShape?: Pick<IAutoMovieMotionHumanHand.IShape, "shape" | "curl">;
  /*
   * The fingers' own weight, from the relaxed cascade to the target's shape,
   * when the hand is shaped on another clock than it is carried: a catch's
   * hand is formed by its `prepare` instant, before the arm reaches the ball
   * (Lacquaniti and Maioli 1989). The move's `weight` when absent.
   */
  shaped?: (t: number) => number;
};
