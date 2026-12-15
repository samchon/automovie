import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDoubleScull } from "../../vehicles/water/AutoMovieArchetypeDoubleScull";

/** Units of the fixed reference dimensions. */
export const DOUBLE_SCULL_UNITS: Readonly<
  Record<AutoMovieArchetypeDoubleScull.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  beam: "m",
  oarLength: "m",
  mass: "kg",
};
