import type { IGrassProportions } from "./IGrassProportions";

/** The clump's parts that no drawn dimension states; every value is provisional. */
export const GRASS_PROPORTIONS: Readonly<IGrassProportions> = {
  blades: 14,
  bladeLean: 180 / 7,
  bladeThickness: 0.0005,
  culms: 5,
  culmBearing: 36,
  culmRadius: 0.0012,
  crown: 0.25,
  raceme: 0.15,
};
