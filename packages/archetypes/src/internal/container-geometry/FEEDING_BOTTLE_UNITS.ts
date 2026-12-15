import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeFeedingBottle } from "../../props/container/AutoMovieArchetypeFeedingBottle";

/** Each feeding-bottle dimension's unit. */
export const FEEDING_BOTTLE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeFeedingBottle.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  mass: "kg",
};
