import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";

/** Units of the hairbrush and hairdryer measurements. */
export const HAIR_CARE_UNITS: Readonly<
  Record<AutoMovieArchetypeHairCare.Dimension, AutoMovieModelUnit>
> = {
  handleLength: "m",
  handleWidth: "m",
  handleThickness: "m",
  headLength: "m",
  headWidth: "m",
  headThickness: "m",
  bristleLength: "m",
  bristleRadius: "m",
  bristleSpacing: "m",
  handleSetback: "m",
  motorMass: "kg",
  bodyDiameter: "m",
  bodyLength: "m",
  nozzleDiameter: "m",
  nozzleLength: "m",
  handleDepth: "m",
  switchTravel: "m",
  mass: "kg",
};
