import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BIN_UNITS: Readonly<
  Record<AutoMovieArchetypeBin.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  top: "m",
  reach: "m",
  handle: "m",
  wheel: "m",
  mass: "kg",
};
