import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";

/** Each box dimension's unit, which its band shares. */
export const BOX_UNITS: Readonly<
  Record<AutoMovieArchetypeBox.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
  load: "kg",
  rating: "kg",
  board: "m",
  minorReach: "m",
};
