import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";

/** Each dimension's unit. */
export const POLO_MALLET_UNITS: Readonly<
  Record<AutoMovieArchetypePoloMallet.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  headLength: "m",
  headDiameter: "m",
  gripDiameter: "m",
  mass: "kg",
};
