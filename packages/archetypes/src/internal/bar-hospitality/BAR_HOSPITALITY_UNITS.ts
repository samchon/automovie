import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";

/** The unit of every shaker and espresso machine measurement. */
export const BAR_HOSPITALITY_UNITS: Readonly<
  Record<AutoMovieArchetypeBarHospitality.Dimension, AutoMovieModelUnit>
> = {
  baseDiameter: "m",
  tinDiameter: "m",
  tinHeight: "m",
  wallThickness: "m",
  neckDiameter: "m",
  shoulderHeight: "m",
  neckHeight: "m",
  capHeight: "m",
  width: "m",
  depth: "m",
  height: "m",
  plinthHeight: "m",
  columnDepth: "m",
  headHeight: "m",
  groupDiameter: "m",
  groupDrop: "m",
  basketHeight: "m",
  handleLength: "m",
  handleDiameter: "m",
  trayDepth: "m",
  trayHeight: "m",
  wandDiameter: "m",
  wandLength: "m",
  buttonDiameter: "m",
  buttonTravel: "m",
  tamperDiameter: "m",
  tamperHeight: "m",
  mass: "kg",
};
