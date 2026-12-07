/**
 * Quads one grid axis of `count` cells spans.
 *
 * A single cell spans none, which is what makes a one-cell-wide pond a line
 * rather than a surface: it draws nothing at all, and inventing a sliver for it
 * would be inventing geometry. The panel beside it needs no such helper because
 * the soft-body domain publishes its own drawn triangle count; the fluid budget
 * states cells and faces but not the surface it draws, so this is derived here
 * from the grid the surface geometry reads.
 */
export function gridAxisQuads(count: number): number {
  return count > 1 ? count - 1 : 0;
}
