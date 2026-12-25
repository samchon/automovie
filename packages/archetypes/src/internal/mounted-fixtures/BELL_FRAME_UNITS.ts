import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";

/** Model lengths are metres, turns are degrees and mass is kilograms. */
export const BELL_FRAME_UNITS: Readonly<
  Record<AutoMovieArchetypeBellFrame.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  postWidth: "m",
  roofRise: "m",
  eaves: "m",
  plinthHeight: "m",
  stepDepth: "m",
  bellDiameter: "m",
  bellHeight: "m",
  bellWall: "m",
  bellTravel: "degrees",
  clapperLength: "m",
  clapperTravel: "degrees",
  mass: "kg",
  mouthDrop: "m",
  mouthRadius: "m",
  mouthReach: "m",
  clapperThrow: "m",
  clapperDrop: "m",
};
