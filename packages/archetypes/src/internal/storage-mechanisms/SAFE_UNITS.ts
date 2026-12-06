import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSafe } from "../../furniture/AutoMovieArchetypeSafe";

/** Metres for body and door geometry, kilograms for body mass. */
export const SAFE_UNITS: Readonly<Record<AutoMovieArchetypeSafe.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  height: "m",
  width: "m",
  depth: "m",
  clearHeight: "m",
  clearWidth: "m",
  door: "m",
  mass: "kg",
};
