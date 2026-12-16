import type { IGltfSparse } from "./IGltfSparse";

/** Tightly packed attribute, matrix or sparse replacement data. */
export interface IGltfAccessor {
  /**
   * Zero-based view index. The accessor starts at byte zero of the view.
   *
   * @minimum 0
   */
  readonly bufferView?: number;

  /** Sorted replacement indices and explicit values over an implicit zero base. */
  readonly sparse?: IGltfSparse;

  /** UNSIGNED_BYTE, UNSIGNED_SHORT, UNSIGNED_INT or FLOAT. */
  readonly componentType: 5121 | 5123 | 5125 | 5126;

  /**
   * Element count after grouping scalar components.
   *
   * @exclusiveMinimum 0
   */
  readonly count: number;

  /** Element shape. */
  readonly type: "SCALAR" | "VEC2" | "VEC3" | "VEC4" | "MAT4";

  /** Per-component lower bounds in encoded precision. */
  readonly min?: readonly number[];

  /** Per-component upper bounds in encoded precision. */
  readonly max?: readonly number[];
}

