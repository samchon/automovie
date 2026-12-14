/*
 * Sort the wall ends and authored opening edges numerically after exact Set
 * deduplication. Admitted edges are the premise; no tolerance weld or
 * coordinate repair changes them. O(E log E) time/O(E) new list storage returns
 * to the wall call without retained state.
 */
export function sortedCuts(extent: number, edges: readonly number[]): number[] {
  return [...new Set([0, extent, ...edges])].sort(
    (a: number, b: number): number => a - b,
  );
}
