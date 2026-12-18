import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

/**
 * The flat colour each kind is drawn in, picture only: a glazed mug, clear
 * glass, brown glass for beer, a clear pale blue for water and dark green glass
 * for wine, so the bottles are told apart on a still.
 */
export const DRINKWARE_COLORS: Readonly<Record<AutoMovieArchetypeDrinkware.Kind, string>> = {
  mug: "#e8e4da",
  cup: "#f4f2ec",
  glass: "#a9c8d8",
  wineGlass: "#a9c8d8",
  beerBottle: "#6b3f1d",
  waterBottle: "#cdeaf8",
  wineBottle: "#1f4d2b",
};
