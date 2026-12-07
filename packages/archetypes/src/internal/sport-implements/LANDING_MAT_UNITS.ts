import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLandingMat } from "../../sport/AutoMovieArchetypeLandingMat";

/** Each landing mat dimension's unit. */
export const LANDING_MAT_UNITS: Readonly<
  Record<
    AutoMovieArchetypeLandingMat.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};
