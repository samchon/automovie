import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { PourVesselDimension } from "./PourVesselDimension";

/**
 * The units written into each archetype's provenance.
 */
export const POUR_VESSEL_UNITS: Readonly<Record<PourVesselDimension, AutoMovieArchetypeDrawSession.Unit>> = {
  height: "m",
  diameter: "m",
  mass: "kg",
};
