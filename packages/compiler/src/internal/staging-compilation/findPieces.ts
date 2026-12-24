import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

/**
 * The curves that a body has at a second as seen from one side, or `null` without any.
 *
 * At the first and at the last second of a body only one side has curves, and it counts
 * for both.
 */
export function findPieces(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieResolvedPieces | null {
  const around: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one) => one.body === body && one.interval.start <= second && second <= one.interval.end,
  );
  return (
    around.find((one) => (side === "left" ? one.interval.start < second : second < one.interval.end)) ??
    around[0] ??
    null
  );
}
