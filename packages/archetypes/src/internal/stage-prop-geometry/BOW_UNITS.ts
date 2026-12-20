import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BOW_UNITS: Readonly<
  Record<AutoMovieArchetypeBow.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  depth: "m",
  brace: "m",
  draw: "N",
  nockHeight: "m",
  mass: "kg",
  triggerTravel: "m",
  riserLength: "m",
};
