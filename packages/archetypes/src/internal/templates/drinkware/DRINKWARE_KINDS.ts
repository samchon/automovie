import type { AutoMovieArchetypeDrinkware } from "../../../templates/props/AutoMovieArchetypeDrinkware";
import { kindsOf } from "./authored-measures/kindsOf";

export const DRINKWARE_KINDS: readonly AutoMovieArchetypeDrinkware.Kind[] = kindsOf<AutoMovieArchetypeDrinkware.Kind>({
  mug: true,
  cup: true,
  glass: true,
  wineGlass: true,
  beerBottle: true,
  waterBottle: true,
  wineBottle: true,
});
