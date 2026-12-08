/** A ratio of a stride reduced to [0, 1). */
export function wrapLeggedTablePhase(ratio: number): number {
  return ratio - Math.floor(ratio);
}
