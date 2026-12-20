import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";

/** The unit of each helicopter dimension. */
export const HELICOPTER_UNITS: Readonly<
  Record<AutoMovieArchetypeHelicopter.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  rotor: "m",
  tailRotor: "m",
  mass: "kg",
  noseAheadRatio: "",
  shoulderBehindRatio: "",
  cabinBackRatio: "",
  skidAheadRatio: "",
  finRatio: "",
  floorRatio: "",
  roofRatio: "",
  boomRatio: "",
  chinRatio: "",
  noseTopRatio: "",
  noseHalfRatio: "",
  boomHalfRatio: "",
  boomTaperRatio: "",
  treadRatio: "",
  hubRadius: "m",
  mastRadius: "m",
  skidRadius: "m",
  mainChord: "m",
  tailChord: "m",
  bladeThickness: "m",
  tailHubOffset: "m",
  finThickness: "m",
};
