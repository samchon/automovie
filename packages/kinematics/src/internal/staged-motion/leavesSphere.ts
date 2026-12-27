import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * How far the length of an attitude at a knot may lie from 1, beside the rounding.
 *
 * A curve of an attitude is a cubic in four numbers between knots of length 1, so it leaves the unit sphere
 * between them, at most as far as the chord does whose ends these knots are. The middle of the chord has the length
 * `cos(a / 2)` for the angle `a` between both quaternions. A knot that was laid inside such a cubic lies as far
 * from the sphere as the cubic does there. At the ends of a curve nothing says how far that is, and the answer is 0.
 *
 * @param isUnit Tells whether the curve has the length 1 at a knot.
 */
export function leavesSphere(
  { times, coefficients }: IAutoMovieStagedCurve,
  knot: number,
  isUnit: (knot: number) => boolean,
): number {
  const last: number = times.length - 1;
  let [before, after]: [number, number] = [knot - 1, knot + 1];
  while (before >= 0 && !isUnit(before)) --before;
  while (after <= last && !isUnit(after)) ++after;
  if (before < 0 || after > last) return 0;
  let squared: number = 0;
  for (let c: number = 0; c < 16; c += 4) {
    const end: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
      coefficients,
      16 * (after - 1) + c,
      times[after]! - times[after - 1]!,
    );
    const middle = (coefficients[16 * before + c]! + end) / 2;
    squared += middle * middle;
  }
  return 1 - Math.sqrt(squared);
}
