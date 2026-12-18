import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";

/** Units used for window sizes, sash motion and assembled mass. */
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
};
