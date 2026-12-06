import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeKettlebell } from "../../gym/AutoMovieArchetypeKettlebell";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const KETTLEBELL_UNITS: Readonly<
  Record<AutoMovieArchetypeKettlebell.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  diameter: "m",
  handleDiameter: "m",
  mass: "kg",
};
