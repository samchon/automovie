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
  snareDepth: "m",
  snareHeight: "m",
  tomDiameter: "m",
  tomDepth: "m",
  tomHeight: "m",
  floorTomDiameter: "m",
  floorTomDepth: "m",
  hiHatDiameter: "m",
  hiHatHeight: "m",
  hiHatGap: "m",
  cymbalDiameter: "m",
  rideHeight: "m",
  crashHeight: "m",
  pedalLength: "m",
  pedalHeight: "m",
  pedalTravel: "degrees",
  standDiameter: "m",
  standSpread: "m",
  snareSide: "m",
  snareBack: "m",
  tomSide: "m",
  tomFront: "m",
  floorTomSide: "m",
  floorTomBack: "m",
  hiHatSide: "m",
  hiHatBack: "m",
  rideSide: "m",
  rideFront: "m",
  crashSide: "m",
  crashFront: "m",
  throneBack: "m",
  mass: "kg",
};
