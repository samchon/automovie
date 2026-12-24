import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";

/** Each dimension's unit. */
export const RACE_RAIL_UNITS: Readonly<
  Record<AutoMovieArchetypeRaceRail.Dimension, AutoMovieModelUnit>
> = {
  lap: "m",
  radius: "m",
  height: "m",
  post: "m",
  spacing: "m",
  mass: "kg",
};
