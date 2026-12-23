import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";

/** Each squash court dimension's unit. */
export const SQUASH_COURT_UNITS: Readonly<
  Record<AutoMovieArchetypeSquashCourt.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  front: "m",
  back: "m",
  tin: "m",
  tinDepth: "m",
  short: "m",
  thickness: "m",
  mass: "kg",
};
