import * as animals from "./animals";
import * as architecture from "./architecture";
import * as furniture from "./furniture";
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
 * Every key is a subpath of the package, such as `@automovie/archetypes/props`,
 * and its value is what that subpath exports.
 */
export const AutoMovieArchetypeFamilies = {
  props,
  furniture,
  architecture,
  vehicles,
  animals,
  weapons,
  gym,
  sport,
  music,
  nature,
} as const;
