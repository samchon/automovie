import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TABLE_UNITS: Readonly<
  Record<AutoMovieArchetypeTable.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  depth: "m",
  mass: "kg",
};
