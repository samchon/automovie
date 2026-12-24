import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;

/**
 * Apply scale, rotation, then translation to a local point.
 *
 * Rotation is used as supplied. A non-unit quaternion distorts the point.
 *
 * @param transform The local-to-parent transform.
 * @param point The point in local coordinates.
 * @returns The point in parent coordinates.
 */
export function placeTransformedPoint(
  transform: IAutoMovieTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return add(
    transform.translation,
    rotateVector(transform.rotation, {
      x: point.x * transform.scale.x,
      y: point.y * transform.scale.y,
      z: point.z * transform.scale.z,
    }),
  );
}
