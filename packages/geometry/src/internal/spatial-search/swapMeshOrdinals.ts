/**
 * Swap two entries of the ordinal range during partitioning.
 *
 * Adapted from mourner/quickselect, index.js,
 * c26429fd0a6f7b63b48a269e04748c34e8c0c5f4 (ISC License, Copyright (c) 2024,
 * Vladimir Agafonkin; the full notice is in `partitionMeshOrdinals.ts`).
 *
 * @reference [quickselect](https://github.com/mourner/quickselect): the swap of two
 * entries
 */
export function swapMeshOrdinals(
  order: Int32Array,
  i: number,
  j: number,
): void {
  const ordinal: number = order[i]!;
  order[i] = order[j]!;
  order[j] = ordinal;
}
