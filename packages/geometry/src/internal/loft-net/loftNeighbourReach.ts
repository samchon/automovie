/**
 * Widths of a join and cells within which a vertex knows the other part.
 * ESTIMATE: a carried crossing presses distances to half at most, leaving
 * room for the join. Half of the cells also exceeds two LOFT_ROOM cells.
 */
export function loftNeighbourReach(width: number, detail: number): number {
  return 3 * width + 4 * detail;
}
