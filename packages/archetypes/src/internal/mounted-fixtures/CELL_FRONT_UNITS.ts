import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const CELL_FRONT_UNITS: Readonly<
  Record<AutoMovieArchetypeCellFront.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  diameter: "m",
  spacing: "m",
  brace: "m",
  flat: "m",
  flatWidth: "m",
  mass: "kg",
};
