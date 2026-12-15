import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmJacobian,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Place the collider in its carrying segment's world frame.
 * Parameter collider: The collider in segment-local coordinates.
 * Returns: The reader of the collider's world pose at the arm placed.
 */
export function prepareHumanArmColliderPose(
  collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider,
): (
  placed: IAutoMovieMotionHumanArmJacobian.IChain,
) => IAutoMovieMotionHumanColliders.IPlaced["pose"] {
  const { owner, pose }: IAutoMovieMotionHumanArmGeometry.IFrameCollider =
    collider;
  return (
    placed: IAutoMovieMotionHumanArmJacobian.IChain,
  ): IAutoMovieMotionHumanColliders.IPlaced["pose"] => {
    const o: IAutoMovieVector3 =
      owner === "upper"
        ? placed.shoulder
        : owner === "lower"
          ? placed.elbow
          : placed.wrist;
    const w: IAutoMovieQuaternion =
      owner === "upper"
        ? placed.upper
        : owner === "lower"
          ? placed.lower
          : placed.hand;
    return {
      ...pose,
      position: AutoMovieCoreVector3.add(
        o,
        AutoMovieCoreQuaternion.rotateVector(w, pose.position),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(w, pose.rotation),
    };
  };
}
