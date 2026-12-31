import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDiveMask } from "../../../../../templates/props/AutoMovieArchetypeDiveMask";

/** Each dimension's unit, which its band shares. */
export const DIVE_MASK_UNITS: Readonly<
  Record<AutoMovieArchetypeDiveMask.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  mass: "kg",
  lensDepth: "m",
  skirtDepth: "m",
  skirtThickness: "m",
  strapReach: "m",
  strapHeight: "m",
  strapThickness: "m",
  seatDepth: "m",
  noseReach: "m",
};
