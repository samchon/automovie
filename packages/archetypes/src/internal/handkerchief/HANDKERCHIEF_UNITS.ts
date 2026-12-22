import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";

/** Units of the handkerchief measurements. */
export const HANDKERCHIEF_UNITS: Readonly<
  Record<AutoMovieArchetypeHandkerchief.Dimension, AutoMovieModelUnit>
> = {
  sideLength: "m",
  thickness: "m",
  arealMass: "kg/m2",
};
