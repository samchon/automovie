import type { IGltfSparseIndices } from "./IGltfSparseIndices";

/** Relative morph deltas with positive support. */
export interface IGltfSparse {
  /**
   * Number of explicitly stored vertices.
   *
   * @exclusiveMinimum 0
   */
  readonly count: number;

  /** Unsigned vertex indices in ascending order. */
  readonly indices: IGltfSparseIndices;

  /** Packed relative deltas. */
  readonly values: Record<"bufferView", number>;
}
