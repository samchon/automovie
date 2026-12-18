import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

/**
 * The readable name of each kind.
 */
export const DRINKWARE_NAMES: Readonly<Record<AutoMovieArchetypeDrinkware.Kind, string>> = {
  mug: "mug",
  cup: "cup",
  glass: "drinking glass",
  wineGlass: "wine glass",
  beerBottle: "beer bottle",
  waterBottle: "water bottle",
  wineBottle: "wine bottle",
};
