import type { ILatticeRange } from "./ILatticeRange";

/*
 * The inclusive lattice range whose cells can still touch the region.
 *
 * A cell contributes when a module reaching `reach` from its origin can still
 * meet the region's own span, so the range is the region widened by the reach
 * and then divided by the pitch. Widening before dividing is what keeps a
 * module laid across a cell border from being lost at the region's edge.
 */
export function latticeRange(
  min: number,
  max: number,
  origin: number,
  period: number,
  reach: number,
): ILatticeRange {
  const range: ILatticeRange = {
    min: Math.floor((min - reach - origin) / period),
    max: Math.ceil((max + reach - origin) / period),
  };
  if (range.min > range.max)
    throw new Error("pattern lattice bounds must be ordered");
  return range;
}
