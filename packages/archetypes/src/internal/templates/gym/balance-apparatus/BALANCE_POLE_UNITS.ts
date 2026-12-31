import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBalancePole } from "../../../../templates/gym/AutoMovieArchetypeBalancePole";

/** Each dimension's unit. */
export const BALANCE_POLE_UNITS: Readonly<
  Record<AutoMovieArchetypeBalancePole.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  grip: "m",
  hand: "m",
  mass: "kg",
  drop: "m",
};
