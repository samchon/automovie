import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGjkProofPair } from "./IGjkProofPair";

/*
 * A simplex of the cores' difference: up to four points, packed as x, y, z in
 * `points`, with each point's second-solid support in `sources` where the
 * witness query keeps them. JoltPhysics 7f019b7 keeps its simplex the same
 * way, in fixed arrays (`Jolt/Geometry/GJKClosestPoint.h`, `mY`, `mP`, `mQ`),
 * so an iteration allocates nothing.
 */
export interface IGjkSimplex {
  points: Float64Array;
  count: number;
  sources: (IAutoMovieVector3 | undefined)[];
  proof: ISimplexProof | undefined;

  /*
   * The last reduction's point nearest the origin, and the slots of the
   * feature it lies on, in the order the simplex keeps them.
   */
  closestX: number;
  closestY: number;
  closestZ: number;
  kept: Int8Array;
  keptCount: number;

  /*
   * Staging for a cut and for the best face of a tetrahedron.
   */
  staged: Float64Array;
  stagedSources: (IAutoMovieVector3 | undefined)[];
  bestKept: Int8Array;
}

interface ISimplexProof {
  pairs: IGjkProofPair[];
  staged: IGjkProofPair[];
  weights: Float64Array;
  bestWeights: Float64Array;
}
