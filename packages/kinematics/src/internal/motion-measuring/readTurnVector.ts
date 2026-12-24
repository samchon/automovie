import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { turnOtherWay } from "./turnOtherWay";

/**
 * The rotation vector of a frame whose three axes are given, in radians.
 *
 * Of the two vectors of a rotation it is the one that lies nearer to `near`, and the
 * shorter one without it.
 *
 * @param axes x, y and z of the first, second and third axis.
 */
export function readTurnVector(
  axes: Float64Array,
  near: Float64Array | null,
): Float64Array {
  const axis = (at: number): IAutoMovieVector3 => ({
    x: axes[at]!,
    y: axes[at + 1]!,
    z: axes[at + 2]!,
  });
  const turn: IAutoMovieQuaternion = AutoMovieGeometryMath.quaternionFromBasis(
    axis(0),
    axis(3),
    axis(6),
  );
  const short: Float64Array = new Float64Array(3);
  AutoMovieGeometryRotationVectorOperations.vectorOfTurn(
    turn.x,
    turn.y,
    turn.z,
    turn.w,
    short,
    0,
  );
  if (near === null) return short;
  const long: Float64Array = turnOtherWay(short);
  const away = (one: Float64Array): number =>
    (one[0]! -
      near[0]!) ** 2 +
      (one[1]! -
      near[1]!) ** 2 +
      (one[2]! -
      near[2]!) ** 2;
  return away(short) <= away(long) ? short : long;
}
