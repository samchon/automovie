import type { AutoMovieArchetypeDrinkware } from "../../../templates/props/AutoMovieArchetypeDrinkware";
import { VESSEL_DIMENSIONS } from "./tableware-geometry/VESSEL_DIMENSIONS";

export const DRINKWARE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeDrinkware.Kind, Readonly<Partial<Record<AutoMovieArchetypeDrinkware.Dimension, number>>>>
> = {
  mug: { ...VESSEL_DIMENSIONS.mug, mass: 0.31 },
  cup: VESSEL_DIMENSIONS.cup,
  glass: { ...VESSEL_DIMENSIONS.glass, mass: 0.23 },
  wineGlass: { ...VESSEL_DIMENSIONS.wineGlass, mass: 0.19 },
  beerBottle: VESSEL_DIMENSIONS.beerBottle,
  waterBottle: { ...VESSEL_DIMENSIONS.waterBottle, mass: 0.0225 },
  wineBottle: { ...VESSEL_DIMENSIONS.wineBottle, mass: 0.5 },
};
