/*
 * Sort the wall ends and canonical opening cut cells numerically after exact
 * Set deduplication. Coordinates arrive already canonicalized to the shared
 * mesh weld lattice, so distinct cells remain distinct geometry and touches
 * share one cut. O(E log E) time/O(E) new list storage returns to the wall
 * call without retained state.
 */
export function sortedCuts(extent: number, edges: readonly number[]): number[] {
  return [...new Set([0, extent, ...edges])].sort(
    (a: number, b: number): number => a - b,
  );
}
