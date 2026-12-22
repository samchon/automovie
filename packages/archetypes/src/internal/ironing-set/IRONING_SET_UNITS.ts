import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";

/** The unit of every iron and board measurement. */
export const IRONING_SET_UNITS: Readonly<
  Record<AutoMovieArchetypeIroningSet.Dimension, AutoMovieModelUnit>
> = {
  soleLength: "m",
  soleWidth: "m",
  soleThickness: "m",
  bodyHeight: "m",
  handleHeight: "m",
  handleDiameter: "m",
  dialDiameter: "m",
  buttonDiameter: "m",
  buttonTravel: "m",
  height: "m",
  boardLength: "m",
  boardWidth: "m",
  boardThickness: "m",
  noseLength: "m",
  legDiameter: "m",
  restLength: "m",
  mass: "kg",
};
