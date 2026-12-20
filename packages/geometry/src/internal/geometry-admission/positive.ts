/**
 * Refuse a physical dimension that is not strictly above zero.
 *
 * The procedural builders, surface-pattern generators, and opening reveal call
 * it on widths, heights, depths, thicknesses, and pattern periods before they
 * emit anything, so a zero or negative extent fails with the caller's own name
 * for it instead of producing a collapsed mesh.
 * Parameter value: Dimension to admit, in the caller's unit: metres, or
 * pattern-plane units for a pattern period.
 * Parameter label: Name the error message gives the dimension.
 * Error `<label> must be > 0` when the value is refused.
 */
export function positive(value: number, label: string): void {
  if (!(value > 0 && Number.isFinite(value))) throw new Error(`${label} must be > 0`);
}
