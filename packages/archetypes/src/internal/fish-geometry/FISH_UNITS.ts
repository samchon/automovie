import type { AutoMovieArchetypeFish } from "../../animals/aquatic/AutoMovieArchetypeFish";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** The unit of each fish dimension. */
export const FISH_UNITS: Readonly<
  Record<AutoMovieArchetypeFish.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  mass: "kg",
};
