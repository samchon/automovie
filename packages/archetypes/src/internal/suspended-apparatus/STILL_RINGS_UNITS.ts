import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";

/** Metres for the still rings' geometry and kilograms for the model's mass. */
export const STILL_RINGS_UNITS: Readonly<
  Record<AutoMovieArchetypeStillRings.Dimension, AutoMovieModelUnit>
> = {
  opening: "m",
  diameter: "m",
  innerHeight: "m",
  suspension: "m",
  spacing: "m",
  strapLength: "m",
  strapWidth: "m",
  ringMass: "kg",
  strapMass: "kg",
  cableMass: "kg",
  mass: "kg",
};
