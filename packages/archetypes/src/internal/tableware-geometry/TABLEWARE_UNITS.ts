import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTableware } from "../../props/household/AutoMovieArchetypeTableware";

/** Unit table shared by plate catalogue figures and the saucer bands. */
export const TABLEWARE_UNITS: Readonly<
  Record<AutoMovieArchetypeTableware.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};
