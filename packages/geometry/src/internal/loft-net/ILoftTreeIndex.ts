import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/**
 * Single-pass preorder index of a loft composition tree.
 *
 * Captures part occurrences, blend radii, and parent links once so callers can query
 * sides and join radii in O(log(depth + 1)) and compile walks from the
 * parent links without rebuilding a pair matrix. A pair's common ancestor is
 * found at its first question and kept for the next.
 */
export interface ILoftTreeIndex {
  readonly parts: readonly ILoftComposition.IPart[];
  readonly radii: readonly number[];
  readonly nodeTypes: readonly ("union" | "difference")[];
  readonly nodeParent: Int32Array;
  readonly nodeChildSlot: Int32Array;
  readonly leafParent: Int32Array;
  readonly leafChildSlot: Int32Array;
  /** Side of `other` on which `one` shows: -1 within a base from which `one` is subtracted, 1 otherwise. */
  readonly side: (one: number, other: number) => 1 | -1;
  /** Blend radius of the lowest common ancestor of occurrences `one` and `other`. */
  readonly joinWidth: (one: number, other: number) => number;
}
