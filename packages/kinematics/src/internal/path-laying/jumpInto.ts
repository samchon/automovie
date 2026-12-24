import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ILine } from "./ILine";

/**
 * How much a number jumps at the begin of a stretch.
 *
 * @param before The stretch before it, absent at the begin of all.
 * @param first The number that is there at the begin of all, or `null` when nothing moves there.
 */
export function jumpInto(
  line: ILine,
  before: ILine | undefined,
  first: number | null,
): number {
  const begin: number = line.coefficients[0]!;
  const there: number = before
    ? AutoMovieGeometryCubicPieceOperations.cubicValue(
        before.coefficients,
        0,
        before.to - before.from,
      )
    : (first ?? begin);
  return Math.abs(begin - there) <= ROUNDING * (Math.abs(begin) + Math.abs(there))
    ? 0
    : begin - there;
}

/** Share of two numbers below which their difference is rounding. */
const ROUNDING = 1e-12;
