import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";

/** Each snowboard dimension's unit. */
export const SNOWBOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeSnowboard.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  waist: "m",
  stance: "m",
  hip: "m",
  tip: "m",
  thickness: "m",
  rise: "m",
  endLength: "m",
  padHeight: "m",
  padDepth: "m",
  instep: "m",
  strapWidth: "m",
  strapThickness: "m",
  backHeight: "m",
  backThickness: "m",
  opening: "degrees",
  flex: "m",
  mass: "kg",
};
