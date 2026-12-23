import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const FOOD_UNITS: Readonly<
  Record<AutoMovieArchetypeFood.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  diameter: "m",
  tearTravel: "m",
  stalkLength: "m",
  stalkDiameter: "m",
  knuckleLength: "m",
  knuckleDiameter: "m",
  mass: "kg",
};
