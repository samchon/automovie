import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTap } from "../../models/architecture/interior/AutoMovieArchetypeTap";

/** Each dimension's unit, which its band shares. */
export const TAP_UNITS: Readonly<
  Record<AutoMovieArchetypeTap.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  reach: "m",
  outlet: "m",
  mass: "kg",
};
