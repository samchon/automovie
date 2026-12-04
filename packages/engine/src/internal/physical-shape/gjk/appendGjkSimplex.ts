import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGjkProofPair } from "./IGjkProofPair";
import type { IGjkSimplex } from "./IGjkSimplex";

/*
 * Add a point to a simplex.
 */
export function appendGjkSimplex(
  simplex: IGjkSimplex,
  x: number,
  y: number,
  z: number,
  source: IAutoMovieVector3 | undefined,
  proof?: IGjkProofPair,
): void {
  const at: number = 3 * simplex.count;
  simplex.points[at] = x;
  simplex.points[at + 1] = y;
  simplex.points[at + 2] = z;
  simplex.sources[simplex.count] = source;
  if (proof !== undefined) simplex.proof!.pairs[simplex.count] = proof;
  ++simplex.count;
}
