import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";

/**
 * Gives the unit for each dimension in the bands, catalogue figures and provenance.
 */
export const STORAGE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeStorage.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  width: "m",
  height: "m",
  depth: "m",
  pullHeight: "m",
  swing: "degrees",
  travel: "m",
  legs: "m",
  mass: "kg",
};
