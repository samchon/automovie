import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";

/** Units of the blanket measurements. */
export const BLANKET_UNITS: Readonly<
  Record<AutoMovieArchetypeBlanket.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  fold: "m",
  arealMass: "kg/m2",
};
