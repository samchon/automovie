import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLongCane } from "../../models/props/equipment/AutoMovieArchetypeLongCane";

/** Each dimension's unit. */
export const LONG_CANE_UNITS: Readonly<
  Record<AutoMovieArchetypeLongCane.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  gripLength: "m",
  gripDiameter: "m",
  foot: "m",
};
