import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanHandSideSided } from "./humanHandSideSided";

/**
 * A ring of one side from the left frame's: mirrored, its phase reversed so
 * the right side's point at phase t is the mirror of the left's at -t.
 */
export function humanHandSideReflect(
  ring: readonly AutoMovieVector3Tuple[],
  sign: 1 | -1,
): AutoMovieVector3Tuple[] {
  if (sign === 1) return [...ring];
  const n: number = ring.length;
  return ring.map(
    (_: AutoMovieVector3Tuple, m: number): AutoMovieVector3Tuple =>
      humanHandSideSided(ring[(n - m) % n]!, -1),
  );
}
