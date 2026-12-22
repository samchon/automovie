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
  mass: "kg",
};
