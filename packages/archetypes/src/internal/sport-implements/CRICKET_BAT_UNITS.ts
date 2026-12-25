import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";

/** The unit of each size of a cricket bat. */
export const CRICKET_BAT_UNITS: Readonly<
  Record<AutoMovieArchetypeCricketBat.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  width: "m",
  depth: "m",
  edge: "m",
  ridge: "m",
  handleDiameter: "m",
  swell: "m",
  toeDepth: "m",
  shoulder: "m",
  shoulderDepth: "m",
  camber: "m",
  crown: "m",
  bow: "m",
  mass: "kg",
};
