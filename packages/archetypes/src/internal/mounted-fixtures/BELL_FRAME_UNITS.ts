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
  clapperLean: "degrees",
  clapperThrow: "m",
  clapperDrop: "m",
};
