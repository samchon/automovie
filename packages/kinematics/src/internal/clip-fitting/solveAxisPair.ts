import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipAxisPair } from "./IClipAxisPair";
import { turnAbout } from "./turnAbout";

/**
 * The angles of two turns, first about `a` and then about the carried `b`, whose product
 * is nearest to a wanted attitude.
 *
 * The cosine of half the angle between two attitudes is the dot product of their
 * quaternions. It is linear in the half of each angle, so it is a form with a matrix of
 * two rows and two columns, whose greatest value is its greater singular value. Its
 * angles are closed. Where both singular values are equal, the attitude fixes only the
 * sum or the difference of both angles, and the second one keeps `before`.
 *
 * @param before Radians of the second angle to keep where nothing decides it.
 */
export function solveAxisPair(
  wanted: IAutoMovieQuaternion,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  before: number,
): IClipAxisPair {
  const { w } = wanted;
  const alongA: number = AutoMovieGeometryVector3.dot(wanted, a);
  const alongB: number = AutoMovieGeometryVector3.dot(wanted, b);
  const both: number = AutoMovieGeometryVector3.dot(wanted, AutoMovieGeometryVector3.cross(a, b)) - w * AutoMovieGeometryVector3.dot(a, b);
  if (
    Math.min(AutoMovieGeometryMath.hypot(alongA - alongB, w + both), AutoMovieGeometryMath.hypot(alongA + alongB, w - both)) <
    CLIP_DEGENERATE
  ) {
    const rest: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      wanted,
      turnAbout(b, -before),
    );
    return {
      first: 2 * AutoMovieGeometryMath.atan2(AutoMovieGeometryVector3.dot(rest, a), rest.w),
      second: before,
      open: true,
    };
  }
  const difference: number = AutoMovieGeometryMath.atan2(alongA - alongB, w + both);
  const sum: number = AutoMovieGeometryMath.atan2(alongA + alongB, w - both);
  return { first: sum + difference, second: sum - difference, open: false };
}
