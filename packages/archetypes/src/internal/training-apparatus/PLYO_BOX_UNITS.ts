import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypePlyoBox } from "../../gym/AutoMovieArchetypePlyoBox";

/** Each plyometric box dimension's unit. */
export const PLYO_BOX_UNITS: Readonly<
  Record<AutoMovieArchetypePlyoBox.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  mass: "kg",
};
