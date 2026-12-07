import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Bind two admitted grip keys, following Godot Curve3D's separation of
 * prepared position and orientation data from sampling. Both reads use
 * the same clamped minimum-jerk progress.
 */
export function prepareWardrobeHandPath(
  from: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
): (ratio: number) => IAutoMovieRigidTransform {
  const position: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(from.position, to.position);
  const rotation: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (ratio: number): IAutoMovieRigidTransform => {
    const u: number = share(ratio);
    return { position: position(u), rotation: rotation(u) };
  };
}
