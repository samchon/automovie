import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";

/** The unit of each size of a serving tray, which any model's figure for it shares. */
export const TRAY_UNITS: Readonly<
  Record<AutoMovieArchetypeServingTray.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
  wall: "m",
};
