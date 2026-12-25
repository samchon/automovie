import {
  AutoMovieGeometryMath as GeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Repeat a step `count` times in one product, so that a late pass is as exact as the first.
 *
 * A step with the turn `t` about an axis is a screw. Along the axis its shift grows evenly.
 * Across it the shifts of all steps are chords of one circle, whose sum is `sin(n t / 2) /
 * sin(t / 2)` times the first one, turned by `(n - 1) t / 2`.
 */
export function powerTransform(
  { position, rotation }: IAutoMovieRigidTransform,
  count: number,
): IAutoMovieRigidTransform {
  const size: number = V.length(rotation);
  if (size === 0) return { position: V.scale(position, count), rotation };
  const axis: IAutoMovieVector3 = V.scale(rotation, 1 / size);
  const half: number = GeometryMath.atan2(size, rotation.w);
  const turnBy = Q.prepareAxisAngle(axis);
  const along: IAutoMovieVector3 = V.scale(axis, V.dot(position, axis));
  const across: IAutoMovieVector3 = V.subtract(position, along);
  return {
    rotation: turnBy(GeometryMath.degrees(2 * half * count)),
    position: V.addScaled(
      V.scale(along, count),
      Q.rotateVector(turnBy(GeometryMath.degrees(half * (count - 1))), across),
      GeometryMath.sin(half * count) / GeometryMath.sin(half),
    ),
  };
}
