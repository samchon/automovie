import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ITimingTrack } from "./ITimingTrack";

/** Degrees that an attitude turns for each unit of the length of its four numbers. */
const DEGREES_FOR_QUATERNION = 360 / Math.PI;

/**
 * The squared slope of a place along its length, or of an attitude along its angle.
 *
 * It is a quartic in each piece. It is stored as its value at the begin and as a cubic
 * without its constant: the slope squared at `u` is `square + 2 (k0 u + k1 u^2 + k2 u^3 +
 * k3 u^4)`. An attitude of unit length turns by twice the length that its four numbers
 * go.
 */
export function squaredSlopes(
  curve: IAutoMovieStagedCurve,
): Pick<ITimingTrack, "cubics" | "squares"> {
  const scale: number = curve.kind === "attitude"
    ? (DEGREES_FOR_QUATERNION * DEGREES_FOR_QUATERNION)
    : 1;
  const count: number = curve.times.length - 1;
  const cubics: Float64Array = new Float64Array(4 * count);
  const squares: Float64Array = new Float64Array(count);
  for (let piece: number = 0; piece < count; ++piece)
    for (let c: number = 0; c < curve.width; ++c) {
      const at: number = 4 * (curve.width * piece + c);
      const first: number = curve.coefficients[at + 1];
      const second: number = 2 * curve.coefficients[at + 2];
      const third: number = 3 * curve.coefficients[at + 3];
      squares[piece] += scale * first * first;
      cubics[4 * piece] += scale * first * second;
      cubics[4 * piece + 1] += scale * (first * third + (second * second) / 2);
      cubics[4 * piece + 2] += scale * second * third;
      cubics[4 * piece + 3] += (scale * third * third) / 2;
    }
  return { cubics, squares };
}
