import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanArmTarget, IAutoMovieMotionHumanEvaluation, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPrimitive, IAutoMovieVector3 } from "@automovie/interface";

import { humanArmTargetGoal } from "./humanArmTargetGoal";
import { humanArmTargetPoint } from "./humanArmTargetPoint";
import { humanHandFingers } from "./humanHandFingers";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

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
export function humanArmMoveMove(props: Move): IAutoMovieMotionHumanPrimitive {
  const limb: "leftArm" | "rightArm" = `${props.side}Arm`;
  function write(
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
    _before?: IAutoMovieMotionHumanPrimitive.Reader,
    resolution?: Parameters<IAutoMovieMotionHumanArmTarget.Frame>[2],
    projection?: Parameters<IAutoMovieMotionHumanArmTarget.Frame>[3],
    evaluation?: IAutoMovieMotionHumanEvaluation,
  ): IAutoMovieMotionHumanPosture {
    const target: IAutoMovieMotionHumanArmTarget.ITarget = props.target(
      posture,
      seconds,
      resolution,
      projection,
      evaluation,
    );
    const s: number = Math.min(1, Math.max(0, props.weight(seconds)));
    const placed: IAutoMovieMotionHumanArmTarget.ITarget =
      s >= 1
        ? target
        : {
            ...target,
            point: bowed(
              posture,
              props.side,
              humanArmTargetPoint(posture, props.origin),
              target.point,
              s,
              props.curvature ?? 0,
            ),
            rotation: AutoMovieEngineQuaternion.slerp(
              AutoMovieEngineQuaternion.multiply(
                humanFrameTurn(posture.yaw),
                props.origin.rotation,
              ),
              target.rotation,
              s,
            ),
          };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
      ...humanHandFingers(
        props.side,
        target.shape,
        target.curl ?? 0,
        props.shaped === undefined
          ? s
          : Math.min(1, Math.max(0, props.shaped(seconds))),
        posture.joints,
      ),
    };
    return {
      ...posture,
      joints,
      limbs: {
        ...posture.limbs,
        [limb]: humanArmTargetGoal(
          props.body,
          props.side,
          placed,
        ),
      },
    };
  }
  return {
    channels: [limb, `${props.side}Hand`],
    from: props.from,
    to: props.to,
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
function bowed(
  posture: Pick<IAutoMovieMotionHumanPosture, "yaw">,
  side: AutoMovieHumanSide,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  share: number,
  curvature: number,
): IAutoMovieVector3 {
  const straight: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    from,
    to,
    share,
  );
  const path: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
  const length: number = AutoMovieEngineVector3.length(path);
  if (curvature === 0 || length < 1e-9) return straight;
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    path,
    1 / length,
  );
  function across(axis: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      axis,
      AutoMovieEngineVector3.scale(
        along,
        AutoMovieEngineVector3.dot(axis, along),
      ),
    );
  }
  const outward: IAutoMovieVector3 = across(
    humanFramePoint(
      { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
      { x: side === "left" ? 1 : -1, y: 0, z: 0 },
    ),
  );
  const direction: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(outward) > 0.1
      ? outward
      : across({ x: 0, y: 1, z: 0 });
  return AutoMovieEngineVector3.add(
    straight,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(direction),
      curvature * length * Math.sin(Math.PI * share),
    ),
  );
}

/*
 * A move whose fingers may be shaped on a clock of their own.
 */
type Move = IAutoMovieMotionHumanArmTarget.IMove & {
  /*
   * The fingers' own weight, from the relaxed cascade to the target's shape,
   * when the hand is shaped on another clock than it is carried: a catch's
   * hand is formed by its `prepare` instant, before the arm reaches the ball
   * (Lacquaniti and Maioli 1989). The move's `weight` when absent.
   */
  shaped?: (seconds: number) => number;
};
