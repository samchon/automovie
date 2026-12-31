/** Sorting the pending rows must cost less than one ordered scan. */
export function canSortOwners(pending: number, total: number): boolean {
  // Both counts fit in the selection array's length. The bit length of
  // pending is exactly ceil(log2(pending + 1)), including zero.
  return pending * (32 - Math.clz32(pending)) < total;
}
