import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

/**
 * A shape with its bounding sphere at its segment's world pose.
 */
export type ReadBoundedHumanArmShape = (
  pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
) => IAutoMovieMotionHumanArmGeometry.IShape;
