import type { AutoMovieArchetypeCellFront } from "../../architecture/building/AutoMovieArchetypeCellFront";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const CELL_FRONT_UNITS: Readonly<
  Record<AutoMovieArchetypeCellFront.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  diameter: "m",
  spacing: "m",
  brace: "m",
  flat: "m",
  mass: "kg",
};
