import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";

/** Units of the drum kit measurements. */
export const DRUM_UNITS: Readonly<
  Record<AutoMovieArchetypeDrumKit.Dimension, AutoMovieModelUnit>
> = {
  throneHeight: "m",
  throneDiameter: "m",
  bassDiameter: "m",
  bassDepth: "m",
  snareDiameter: "m",
  snareHeight: "m",
  tomDiameter: "m",
  floorTomDiameter: "m",
  hiHatDiameter: "m",
  hiHatHeight: "m",
  hiHatGap: "m",
  cymbalDiameter: "m",
  cymbalHeight: "m",
  pedalLength: "m",
  pedalHeight: "m",
  pedalTravel: "degrees",
  spacing: "m",
  mass: "kg",
};
