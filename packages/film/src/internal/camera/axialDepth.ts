import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Signed depth of a world point along the camera viewing axis; behind the lens is negative. */
export function axialDepth(
  camera: IAutoMovieResolvedCamera,
  target: IAutoMovieVector3,
): number {
  return AutoMovieGeometryVector3.dot(
    AutoMovieGeometryQuaternion.rotateVector(camera.rotation, {
      x: 0,
      y: 0,
      z: -1,
    }),
    AutoMovieGeometryVector3.subtract(target, camera.position),
  );
}
