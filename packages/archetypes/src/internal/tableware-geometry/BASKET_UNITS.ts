import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCarryBasket } from "../../models/props/container/AutoMovieArchetypeCarryBasket";
import { TRAY_UNITS } from "./TRAY_UNITS";

/** The unit of each size of a carry basket: a tray's and those of its bar. */
export const BASKET_UNITS: Readonly<
  Record<AutoMovieArchetypeCarryBasket.Dimension, AutoMovieModelUnit>
> = {
  ...TRAY_UNITS,
  grip: "m",
  clearance: "m",
  fold: "degrees",
};
