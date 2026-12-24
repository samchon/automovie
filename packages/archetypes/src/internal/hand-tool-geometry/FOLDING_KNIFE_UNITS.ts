import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";

/** Each folding knife dimension's unit. */
export const FOLDING_KNIFE_UNITS: Readonly<
  Record<AutoMovieArchetypeFoldingKnife.Dimension, AutoMovieModelUnit>
> = {
  blade: "m",
  handle: "m",
  width: "m",
  thickness: "m",
  bladeThickness: "m",
  setback: "m",
  stud: "m",
  studRadius: "m",
  mass: "kg",
};
