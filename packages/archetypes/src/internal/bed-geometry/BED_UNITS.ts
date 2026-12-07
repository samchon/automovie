import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Metres for bed geometry and kilograms for empty model mass. */
export const BED_UNITS: Readonly<
  Record<AutoMovieArchetypeBed.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  length: "m",
  height: "m",
  thickness: "m",
  overallLength: "m",
  overallWidth: "m",
  litter: "m",
  rail: "m",
  gap: "m",
  clearance: "m",
  mass: "kg",
};
