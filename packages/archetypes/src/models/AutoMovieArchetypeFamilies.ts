import * as animals from "./animals";
import * as architecture from "./architecture";
import * as furniture from "./furniture";
import * as garment from "./garment";
import * as gym from "./gym";
import * as music from "./music";
import * as nature from "./nature";
import * as props from "./props";
import * as sport from "./sport";
import * as vehicles from "./vehicles";
import * as weapons from "./weapons";

/**
 * The published model families, each holding its producers by public name.
 *
 * Each key groups producers available from the package root. A garment is drafted from its
 * wearer, so the producers of `garment` have `draft` where the others have
 * `create`.
 */
export const AutoMovieArchetypeFamilies = {
  props,
  furniture,
  architecture,
  vehicles,
  animals,
  weapons,
  garment,
  gym,
  sport,
  music,
  nature,
} as const;
