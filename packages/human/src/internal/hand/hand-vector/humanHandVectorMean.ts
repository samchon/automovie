import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Mean of one coordinate of a ring of points. */
export function humanHandVectorMean(
  ring: AutoMovieVector3Tuple[],
  c: number,
): number {
  return (
    ring.reduce(
      (s: number, p: AutoMovieVector3Tuple): number => s + p[c]!,
      0,
    ) / ring.length
  );
}
