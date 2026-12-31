import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDressGlove } from "../../../../../templates/props/AutoMovieArchetypeDressGlove";

/** Units of every glove measurement. */
export const DRESS_GLOVE_UNITS: Readonly<
  Record<AutoMovieArchetypeDressGlove.Dimension, AutoMovieModelUnit>
> = {
  handLength: "m",
  palmWidth: "m",
  palmDepth: "m",
  cuffLength: "m",
  thickness: "m",
  mass: "kg",
};
