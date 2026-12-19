import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";

/** Each dimension's unit, which its band shares. */
export const BEER_TAP_UNITS: Readonly<
  Record<AutoMovieArchetypeBeerTap.Dimension, AutoMovieModelUnit>
> = {
  mass: "kg",
};
