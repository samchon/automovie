import type { AutoMovieArchetypeHatch } from "../../architecture/AutoMovieArchetypeHatch";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Kilograms for the hatch's mass. */
export const HATCH_UNITS: Readonly<Record<AutoMovieArchetypeHatch.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  mass: "kg",
};
