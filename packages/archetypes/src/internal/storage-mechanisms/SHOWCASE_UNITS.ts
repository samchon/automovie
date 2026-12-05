import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeShowcase } from "../../furniture/AutoMovieArchetypeShowcase";

/** Uses metres for catalogue length and kilograms for catalogue mass. */
export const SHOWCASE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeShowcase.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  mass: "kg",
};
