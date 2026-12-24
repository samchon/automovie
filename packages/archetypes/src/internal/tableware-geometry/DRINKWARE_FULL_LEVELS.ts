import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

/**
 * How high a full charge stands, as a share of the height inside the body, where
 * the author states no level. An open vessel is served below its rim, a wine
 * glass about to its widest place, and a bottle is full to its neck. Authored.
 */
export const DRINKWARE_FULL_LEVELS: Readonly<
  Record<AutoMovieArchetypeDrinkware.Kind, number>
> = {
  mug: 0.8,
  cup: 0.8,
  glass: 0.8,
  wineGlass: 0.45,
  beerBottle: 1,
  waterBottle: 1,
  wineBottle: 1,
};
