import type { IGrowthTwigs } from "./IGrowthTwigs";
import type { fitGrowth } from "./fitGrowth";

/** The limbs of a grown wood, for the copies that another part sets on them. */
export function growthTwigs(
  { wood, place, scale }: fitGrowth.IFitted,
): IGrowthTwigs {
  const bearing: ReadonlySet<number> = new Set(
    wood.map(({ parent }): number => parent),
  );
  return {
    branches: wood.map(
      ({ limb, rows }, index): IGrowthTwigs.IBranch => ({
        limb,
        last: !bearing.has(index),
        stations: rows.map(place),
      }),
    ),
    scale,
  };
}
