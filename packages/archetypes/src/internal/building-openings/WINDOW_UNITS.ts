import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";

/** Units used for window sizes, sash motion, assembled mass and pane fracture. */
export const WINDOW_UNITS: Readonly<
  Record<AutoMovieArchetypeWindow.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  sillHeight: "m",
  handleHeight: "m",
  swing: "degrees",
  travel: "m",
  mass: "kg",
  fractureEnergy: "J",
};
