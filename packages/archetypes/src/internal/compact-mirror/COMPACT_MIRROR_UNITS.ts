import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";

/** Units of the compact and hand mirror measurements. */
export const COMPACT_MIRROR_UNITS: Readonly<
  Record<AutoMovieArchetypeCompactMirror.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  thickness: "m",
  frameWidth: "m",
  handleLength: "m",
  handleWidth: "m",
  handleThickness: "m",
  mass: "kg",
};
