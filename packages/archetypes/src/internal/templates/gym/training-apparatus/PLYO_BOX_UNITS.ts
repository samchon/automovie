import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePlyoBox } from "../../../../templates/gym/AutoMovieArchetypePlyoBox";

/** Each plyometric box dimension's unit. */
export const PLYO_BOX_UNITS: Readonly<
  Record<AutoMovieArchetypePlyoBox.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  mass: "kg",
  board: "m",
};
