import type { AutoMovieArchetypeBoard } from "../../architecture/structure/AutoMovieArchetypeBoard";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeBoard.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  tray: "m",
  mount: "m",
  mass: "kg",
};
