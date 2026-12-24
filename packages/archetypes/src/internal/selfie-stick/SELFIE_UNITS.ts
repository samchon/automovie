import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";

/** Units of the selfie stick measurements. */
export const SELFIE_UNITS: Readonly<
  Record<AutoMovieArchetypeSelfieStick.Dimension, AutoMovieModelUnit>
> = {
  gripLength: "m",
  gripDiameter: "m",
  shaftDiameter: "m",
  sectionLength: "m",
  neckLength: "m",
  overlap: "m",
  extension: "m",
  clampWidth: "m",
  clampDepth: "m",
  clampHeight: "m",
  clampTravel: "m",
  jawThickness: "m",
  pitchTravel: "degrees",
  buttonDiameter: "m",
  buttonTravel: "m",
  strapRadius: "m",
  mass: "kg",
  tubeWall: "m",
  tubePlay: "m",
  gripFloor: "m",
  headDiameter: "m",
  headSeat: "m",
  backWidth: "m",
  bevel: "m",
  buttonPlace: "m",
  buttonHeight: "m",
  buttonSeat: "m",
  strapWidth: "m",
  strapThickness: "m",
};
