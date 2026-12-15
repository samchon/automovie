import type { AutoMovieArchetypeHandhold } from "../../architecture/structure/AutoMovieArchetypeHandhold";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const HANDHOLD_UNITS: Readonly<
  Record<AutoMovieArchetypeHandhold.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  diameter: "m",
  length: "m",
  mass: "kg",
};
