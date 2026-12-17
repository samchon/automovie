import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../architecture/structure/AutoMovieArchetypeBoard";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeBoard.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  tray: "m",
  mount: "m",
  mass: "kg",
};
