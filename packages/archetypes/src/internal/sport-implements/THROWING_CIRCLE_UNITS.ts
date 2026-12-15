import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeThrowingCircle } from "../../sport/field/AutoMovieArchetypeThrowingCircle";

/** Each throwing circle dimension's unit. */
export const THROWING_CIRCLE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeThrowingCircle.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  diameter: "m",
  width: "m",
  radius: "m",
  mass: "kg",
};
