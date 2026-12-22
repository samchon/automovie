import { bearsWeight } from "./bearsWeight";
import type { IFloorBearing } from "./IFloorBearing";

/** Choose the bearings that lead the root: trunk and shins before feet, feet before hands. */
export function leadingBearings(bearings: readonly IFloorBearing[]): readonly IFloorBearing[] {
  const trunk: readonly IFloorBearing[] = bearings.filter(({ part }: IFloorBearing): boolean => bearsWeight(part));
  if (trunk.length) return trunk;
  const feet: readonly IFloorBearing[] = bearings.filter(({ part }: IFloorBearing): boolean => part.endsWith("Foot"));
  return feet.length ? feet : bearings;
}
