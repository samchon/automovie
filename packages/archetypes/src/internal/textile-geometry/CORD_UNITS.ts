import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";

/** Each line dimension's unit. */
export const CORD_UNITS: Readonly<
  Record<AutoMovieArchetypeCord.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  linearMass: "kg/m",
};
