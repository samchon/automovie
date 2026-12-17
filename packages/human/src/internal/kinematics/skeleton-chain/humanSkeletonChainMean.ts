import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Mean of one coordinate of points. */
export function humanSkeletonChainMean(
  points: AutoMovieVector3Tuple[],
  c: number,
): number {
  return (
    points.reduce(
      (s: number, p: AutoMovieVector3Tuple): number => s + p[c]!,
      0,
    ) / points.length
  );
}
