import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLectern } from "../../furniture/AutoMovieArchetypeLectern";

/**
 * Uses metres for geometry, degrees for the reading slope and kilograms for
 * body mass.
 */
export const LECTERN_UNITS: Readonly<
  Record<AutoMovieArchetypeLectern.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  slope: "degrees",
  mass: "kg",
};
