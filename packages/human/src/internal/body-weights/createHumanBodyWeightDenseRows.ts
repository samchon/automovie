import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";

/**
 * Allocate flat CSR storage for un-truncated body weight rows across
 * `vertexCount` skin vertices.
 *
 * Pre-reserves four entries per vertex on average and grows geometrically if
 * denser rows exceed the initial backing capacity.
 */
export function createHumanBodyWeightDenseRows(
  vertexCount: number,
): IHumanBodyWeightDenseRows {
  const initialCapacity: number = Math.max(16, vertexCount * 4);
  const starts: Int32Array = new Int32Array(vertexCount).fill(-1);
  const counts: Int32Array = new Int32Array(vertexCount);
  return {
    starts,
    counts,
    slots: new Int32Array(initialCapacity),
    weights: new Float64Array(initialCapacity),
    length: 0,
    borrowed: [],
  };
}
