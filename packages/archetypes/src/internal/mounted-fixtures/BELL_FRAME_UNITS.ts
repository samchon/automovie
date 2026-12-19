import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";

/** Model lengths are metres and mass is kilograms. */
export const BELL_FRAME_UNITS: Readonly<
  Record<AutoMovieArchetypeBellFrame.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
