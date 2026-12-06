import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStillRings } from "../../gym/AutoMovieArchetypeStillRings";

/** Metres for the still rings' geometry and kilograms for the model's mass. */
export const STILL_RINGS_UNITS: Readonly<
  Record<
    AutoMovieArchetypeStillRings.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  opening: "m",
  diameter: "m",
  innerHeight: "m",
  suspension: "m",
  spacing: "m",
  strapLength: "m",
  strapWidth: "m",
  mass: "kg",
};
