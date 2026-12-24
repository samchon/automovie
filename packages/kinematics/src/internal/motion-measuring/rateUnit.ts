import type { AutoMovieStagingUnit } from "@automovie/interface";

/** The unit of a value in metres or degrees after `order` rates, or `null` where the contract has none. */
export function rateUnit(
  unit: AutoMovieStagingUnit,
  order: number,
): AutoMovieStagingUnit | null {
  if (order === 0) return unit;
  if (unit === "m") return order === 1 ? "m/s" : order === 2 ? "m/s2" : null;
  if (unit === "deg")
    return order === 1 ? "deg/s" : order === 2 ? "deg/s2" : null;
  return null;
}
