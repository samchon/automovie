import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sided } from "./sided";

export function reflect(
  ring: readonly AutoMovieVector3Tuple[],
  sign: 1 | -1,
): AutoMovieVector3Tuple[] {
  if (sign === 1) return [...ring];
  const n: number = ring.length;
  return ring.map(
    (_: AutoMovieVector3Tuple, m: number): AutoMovieVector3Tuple =>
      sided(ring[(n - m) % n]!, -1),
  );
}
