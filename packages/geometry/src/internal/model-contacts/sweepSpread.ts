/** Rank sweep axes by the spread of interval starts per total width. */
export function sweepSpread(low: number, high: number, width: number): number {
  // An overflowing sum of widths gives no ranking information. The
  // chosen axis only orders candidates, whose bounds are still tested.
  if (low === high || width === Infinity) return 0;
  return width === 0 ? Infinity : (high - low) / width;
}
