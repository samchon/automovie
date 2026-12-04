import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function mean(ring: AutoMovieVector3Tuple[], c: number): number {
  return (
    ring.reduce(
      (s: number, p: AutoMovieVector3Tuple): number => s + p[c]!,
      0,
    ) / ring.length
  );
}
