import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLoad } from "../../furniture/AutoMovieArchetypeLoad";

/** Metres for model extents and kilograms for base load mass. */
export const LOAD_UNITS: Readonly<
  Record<AutoMovieArchetypeLoad.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};
