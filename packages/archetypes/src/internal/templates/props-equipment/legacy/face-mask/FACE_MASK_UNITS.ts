import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFaceMask } from "../../../../../templates/props/AutoMovieArchetypeFaceMask";

/** Units of every face mask measurement. */
export const FACE_MASK_UNITS: Readonly<
  Record<AutoMovieArchetypeFaceMask.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  thickness: "m",
  loopReach: "m",
  halfWidth: "m",
  upperOffset: "m",
  lowerOffset: "m",
  upperSpread: "m",
  lowerSpread: "m",
  mass: "kg",
};
