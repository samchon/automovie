import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";

/** Units of the selfie stick measurements. */
export const SELFIE_UNITS: Readonly<
  Record<AutoMovieArchetypeSelfieStick.Dimension, AutoMovieModelUnit>
> = {
  gripLength: "m",
  gripDiameter: "m",
  shaftDiameter: "m",
  shaftLength: "m",
  extension: "m",
  clampWidth: "m",
  clampHeight: "m",
  jawThickness: "m",
  buttonDiameter: "m",
  buttonTravel: "m",
  strapRadius: "m",
  mass: "kg",
};
