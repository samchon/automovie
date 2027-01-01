import type { AutoMovieArchetypeDrinkware } from "../../../templates/props/AutoMovieArchetypeDrinkware";
import { DRINKWARE_REFERENCE } from "./tableware-geometry/DRINKWARE_REFERENCE";

export const DRINKWARE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeDrinkware.Kind, Readonly<Partial<Record<AutoMovieArchetypeDrinkware.Dimension, number>>>>
> = {
  mug: { ...DRINKWARE_REFERENCE.mug, mass: 0.31 },
  cup: DRINKWARE_REFERENCE.cup,
  glass: { ...DRINKWARE_REFERENCE.glass, mass: 0.23 },
  wineGlass: { ...DRINKWARE_REFERENCE.wineGlass, mass: 0.19 },
  beerBottle: DRINKWARE_REFERENCE.beerBottle,
  waterBottle: { ...DRINKWARE_REFERENCE.waterBottle, mass: 0.0225 },
  wineBottle: { ...DRINKWARE_REFERENCE.wineBottle, mass: 0.5 },
};
