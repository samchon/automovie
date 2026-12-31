import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Chord allowance between unit knots, or null for exact cuts of one cubic.
 *
 * A cubic can leave its chord even when both ends coincide. An impact inside it
 * changes only the time origin. Verify all four coefficients of each component
 * against that same original piece. The interior length bound still applies
 * to each piece, including both sides of every cut.
 */
export function leavesSphere(
  { times, coefficients }: IAutoMovieStagedCurve,
  before: number,
  after: number,
  origin: number,
  part: Float64Array,
): number | null {
  let knot = before + 1;
  while (knot < after && leavesSphere.continues(times, coefficients, origin, knot, part)) ++knot;
  if (knot === after) return null;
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

export namespace leavesSphere {
  /** Whether all four component cubics are exact cuts of the same source piece. */
  export function continues(
    times: Float64Array,
    coefficients: Float64Array,
    before: number,
    knot: number,
    part: Float64Array,
  ): boolean {
    const elapsed = times[knot]! - times[before]!;
    for (let c = 0; c < 16; c += 4) {
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        part, 0, coefficients, 16 * before + c, elapsed,
      );
      for (let power = 0; power < 4; ++power)
        if (part[power] !== coefficients[16 * knot + c + power]) return false;
    }
    return true;
  }
}
