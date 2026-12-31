import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

/**
 * Recover a ratio whose intermediate product exceeded binary64's range.
 * On the common dyadic grid every factor is an integer over the unit.
 * Cancel equal numbers of units and round once, at the final quotient.
 * Used only when the ordinary operations would lose a finite result.
 */
export function productRatio(
  top: readonly number[],
  bottom: readonly number[],
): number {
  const grid = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([1, ...top, ...bottom]);
  let numerator = 1n;
  let denominator = 1n;
  for (let i = 0; i < Math.max(top.length, bottom.length); ++i) {
    numerator *= grid[i < top.length ? 1 + i : 0]!;
    denominator *= grid[i < bottom.length ? 1 + top.length + i : 0]!;
  }
  return AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
    { significand: numerator, exponent: 0 },
    { significand: denominator, exponent: 0 },
  );
}
