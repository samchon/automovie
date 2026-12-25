import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDart } from "../../models/sport/equipment/AutoMovieArchetypeDart";

/** Each dart dimension's unit. */
export const DART_UNITS: Readonly<
  Record<AutoMovieArchetypeDart.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  pointLength: "m",
  barrelLength: "m",
  barrelDiameter: "m",
  flightWidth: "m",
  mass: "kg",
};
