import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";

/** Each skateboard dimension's unit. */
export const SKATEBOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeSkateboard.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  wheelbase: "m",
  thickness: "m",
  truck: "m",
  wheel: "m",
  mass: "kg",
};
