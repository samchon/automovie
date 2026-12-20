import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGjkProofPair } from "./IGjkProofPair";

/**
 * A simplex of the cores' difference in fixed arrays.
 *
 * Up to four points are packed as x, y, z in `points`; `sources` holds each
 * point's second-solid support when the witness query keeps it. As in
 * JoltPhysics 7f019b7 (`Jolt/Geometry/GJKClosestPoint.h`), an iteration
 * allocates nothing.
 */
export interface IGjkSimplex {
  points: Float64Array;
  count: number;
  sources: (IAutoMovieVector3 | undefined)[];
  proof: ISimplexProof | undefined;

  /**
   * The last reduction's point nearest the origin.
   *
   * `kept` lists the slots of the feature it lies on, in simplex order.
   */
  closestX: number;
  closestY: number;
  closestZ: number;
  kept: Int8Array;
  keptCount: number;

  /** Staging for a cut and for the best face of a tetrahedron. */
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
