import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

/**
 * What each kind holds when full, litres: the capacity its sources state.
 */
export const DRINKWARE_CAPACITY: Readonly<Record<AutoMovieArchetypeDrinkware.Kind, number>> = {
  mug: 0.24,
  cup: 0.18,
  glass: 0.473,
  wineGlass: 0.215,
  beerBottle: 0.33,
  waterBottle: 0.5,
  wineBottle: 0.75,
};
