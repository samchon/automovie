import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";

/** Units of the production gear measurements. */
export const PRODUCTION_UNITS: Readonly<
  Record<AutoMovieArchetypeProductionGear.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  stickHeight: "m",
  clapTravel: "degrees",
  diameter: "m",
  outerLength: "m",
  innerDiameter: "m",
  innerLength: "m",
  extension: "m",
  micDiameter: "m",
  micLength: "m",
  headHeight: "m",
  spread: "m",
  legDiameter: "m",
  columnDiameter: "m",
  cameraWidth: "m",
  cameraHeight: "m",
  cameraDepth: "m",
  lensDiameter: "m",
  lensLength: "m",
  handleLength: "m",
  panTravel: "degrees",
  tiltDown: "degrees",
  tiltUp: "degrees",
  focusTravel: "degrees",
  mass: "kg",
};
