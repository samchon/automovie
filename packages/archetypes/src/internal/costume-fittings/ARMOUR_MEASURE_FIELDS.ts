import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";

/**
 * The body measurements each kind fits to: a helmet's head, a trunk piece's
 * chest and, for a cuirass, its shoulder and waist heights, and a limb piece's
 * radius and covered length.
 */
export const ARMOUR_MEASURE_FIELDS: Readonly<
  Record<AutoMovieArchetypeArmour.Kind, readonly (keyof IAutoMovieBodyMeasure)[]>
> = {
  openHelmet: ["headRadius"],
  closedHelmet: ["headRadius"],
  brimmedHelmet: ["headRadius"],
  cuirass: ["chestBreadth", "chestDepth", "shoulderHeight", "waistHeight"],
  mail: ["chestBreadth", "chestDepth"],
  gauntlet: ["forearmRadius", "hand"],
  vambrace: ["forearmRadius", "forearm"],
  greave: ["shankRadius", "shank"],
};
