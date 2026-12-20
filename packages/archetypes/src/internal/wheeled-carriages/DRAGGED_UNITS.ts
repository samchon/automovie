import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";

/** Each dimension's unit. */
export const DRAGGED_UNITS: Readonly<
  Record<AutoMovieArchetypeDragged.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  bedLength: "m",
  handleHeight: "m",
  handleSpread: "m",
  mass: "kg",
};
