import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Mean height of a ring. */
export function humanLegLawLevel(
  ring: readonly AutoMovieVector3Tuple[],
): number {
  return (
    ring.reduce(
      (s: number, p: AutoMovieVector3Tuple): number => s + p[1],
      0,
    ) / ring.length
  );
}
