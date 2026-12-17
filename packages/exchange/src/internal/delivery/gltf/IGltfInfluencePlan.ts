import type { IAutoMovieExportObservation } from "@automovie/interface";

/** Separate effects of renormalization and omitting positive influences. */
export interface IGltfInfluencePlan {
  /** References to the emitted banks, in glTF attribute order. */
  readonly indices: readonly (Uint8Array | Uint16Array)[];
  /** Normalized binary32 weights, packed in the same order. */
  readonly weights: readonly Float32Array[];
  /** Signed changes in the source slot order, only for spatial measurements. */
  differences?: Float64Array;
  /** Maximum absolute change in any one joint weight. */
  readonly coefficient: IAutoMovieExportObservation;

  /** Maximum sum of omitted weights on a single vertex. */
  readonly discarded: IAutoMovieExportObservation;
}
