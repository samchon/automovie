import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

import type { projectContactBlocks } from "./projectContactBlocks";

/**
 * Closure-local chronological active-basis state retained inside a single
 * `prepareBoundedSupportSolver` preparation across consecutive same-topology projections.
 *
 * Cleared whenever the CSC constraint topology changes. Never stored in module-level
 * caches or shared across independent solver preparations.
 */
export interface IActiveProjectionState {
  /** Whether the preceding certified projection was an interior zero-distance point. */
  readonly interior: boolean;

  /** Preceding certified scaled primal vector `x[0..n-1]` for nullspace-centered updates. */
  readonly prevX: Float64Array;

  /** Active inequality row indices from the preceding exterior projection. */
  readonly activeRows: readonly number[];

  /** Bound side for each entry in `activeRows`: `+1` for upper bound, `-1` for lower bound. */
  readonly activeSides: readonly (-1 | 1)[];

  /** Last certified face, with the exact scaled coefficients that produced it. */
  readonly face?: {
    readonly matrix: AutoMovieGeometrySparseQuadratic.IMatrix;
    readonly sizes: { readonly most: Float64Array; readonly length: Float64Array };
    readonly basis: ReturnType<typeof projectContactBlocks>["basis"];
  };
}
