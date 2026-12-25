import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";

/** The unit of each size of a tennis net. */
export const TENNIS_NET_UNITS: Readonly<
  Record<AutoMovieArchetypeTennisNet.Dimension, AutoMovieModelUnit>
> = {
  bar: "m",
  height: "m",
  mass: "kg",
  offset: "m",
  post: "m",
  width: "m",
};
