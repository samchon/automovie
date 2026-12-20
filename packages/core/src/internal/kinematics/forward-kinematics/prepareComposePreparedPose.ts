import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

type IPoseFrames = SharedKinematics.IPoseFrames;
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const prepareComposePoseFrames = SharedKinematics.prepareComposePoseFrames;

const identity = AutoMovieGeometryQuaternion.identity;
const create = AutoMovieGeometryVector3.create;

/**
 * Compose admitted frames with the identity at the origin as the default root.
 */
export function prepareComposePreparedPose(
  rig: IPreparedSkeletonRig,
  closure?: readonly number[],
  output?: IPoseFrames,
): (
  articulations: Float64Array,
  root: IAutoMoviePose["root"],
) => IPoseFrames {
  const compose: (
    articulations: Float64Array,
    rootRotation: IAutoMovieQuaternion,
    rootTranslation: IAutoMovieVector3,
  ) => IPoseFrames = prepareComposePoseFrames(rig.tables, closure, output);
  const rotation: IAutoMovieQuaternion = identity();
  const origin: IAutoMovieVector3 = create();
  return (
    articulations: Float64Array,
    root: IAutoMoviePose["root"],
  ): IPoseFrames =>
    compose(
      articulations,
      root?.rotation ?? rotation,
      root?.translation ?? origin,
    );
}
