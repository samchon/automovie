import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";

/** The unit of each size of a volleyball net. */
export const VOLLEYBALL_NET_UNITS: Readonly<
  Record<AutoMovieArchetypeVolleyballNet.Dimension, AutoMovieModelUnit>
> = {
  board: "m",
  height: "m",
  mass: "kg",
  offset: "m",
  post: "m",
  width: "m",
};
