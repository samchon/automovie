import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare a depth reader along one camera's viewing axis so the forward
 * direction is rotated once per camera instead of once per target point.
 */
export function prepareAxialDepth(
  camera: IAutoMovieResolvedCamera,
): (target: IAutoMovieVector3) => number {
  const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    camera.rotation,
    { x: 0, y: 0, z: -1 },
  );
  const position: IAutoMovieVector3 = camera.position;
  return (target: IAutoMovieVector3): number =>
    AutoMovieGeometryVector3.dot(
      forward,
      AutoMovieGeometryVector3.subtract(target, position),
    );
}

/** Signed depth of a world point along the camera viewing axis; behind the lens is negative. */
export function axialDepth(
  camera: IAutoMovieResolvedCamera,
  target: IAutoMovieVector3,
): number {
  return prepareAxialDepth(camera)(target);
}
