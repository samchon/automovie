import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
  const size: number = AutoMovieGeometryVector3.length(rotation);
  if (size === 0) return { position: AutoMovieGeometryVector3.scale(position, count), rotation };
  const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(rotation, 1 / size);
  const half: number = AutoMovieGeometryMath.atan2(size, rotation.w);
  const turnBy = AutoMovieGeometryQuaternion.prepareAxisAngle(axis);
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(axis, AutoMovieGeometryVector3.dot(position, axis));
  const across: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(position, along);
  return {
    rotation: turnBy(AutoMovieGeometryMath.degrees(2 * half * count)),
    position: AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.scale(along, count),
      AutoMovieGeometryQuaternion.rotateVector(turnBy(AutoMovieGeometryMath.degrees(half * (count - 1))), across),
      AutoMovieGeometryMath.sin(half * count) / AutoMovieGeometryMath.sin(half),
    ),
  };
}
