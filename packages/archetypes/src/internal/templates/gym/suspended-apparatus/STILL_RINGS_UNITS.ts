import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStillRings } from "../../../../templates/gym/AutoMovieArchetypeStillRings";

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
  strapThickness: "m",
  cable: "m",
  beamLength: "m",
  beamHeight: "m",
  beamDepth: "m",
  post: "m",
  footWidth: "m",
  footHeight: "m",
  footDepth: "m",
  brace: "m",
  braceReach: "m",
  braceHeight: "m",
  guySpan: "m",
  guyDepth: "m",
  guyDiameter: "m",
  swing: "degrees",
  sway: "degrees",
  mass: "kg",
};
