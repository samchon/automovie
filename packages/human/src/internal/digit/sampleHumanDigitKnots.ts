import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * Sample a closed uniform cubic B-spline at its knots: each knot is
 * `(before + 4 current + after) / 6` of its cyclic neighbours. Ordinary and
 * refined digit sections both read their ring controls through this one
 * periodic stencil; the ring has one control per knot, so its length is the
 * knot count.
 */
export function sampleHumanDigitKnots(
  controls: readonly AutoMovieVector2Tuple[],
): AutoMovieVector2Tuple[] {
  const count: number = controls.length;
  return controls.map(
    (current: AutoMovieVector2Tuple, index: number): AutoMovieVector2Tuple => {
      const before: AutoMovieVector2Tuple =
        controls[(index - 1 + count) % count]!;
      const after: AutoMovieVector2Tuple = controls[(index + 1) % count]!;
      return [
        (before[0] + 4 * current[0] + after[0]) / 6,
        (before[1] + 4 * current[1] + after[1]) / 6,
      ];
    },
  );
}
