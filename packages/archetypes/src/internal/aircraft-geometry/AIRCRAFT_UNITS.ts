import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";

/** The unit of each aircraft dimension. */
export const AIRCRAFT_UNITS: Readonly<
  Record<AutoMovieArchetypeAircraft.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  span: "m",
  height: "m",
  wingArea: "m2",
  chord: "m",
  mass: "kg",
  spinnerAheadRatio: "",
  firewallAheadRatio: "",
  wingLeadAheadRatio: "",
  fuselageBottomRatio: "",
  roofRatio: "",
  tailBottomRatio: "",
  tailTopRatio: "",
  fuselageWidthRatio: "",
  tailHalfWidthRatio: "",
  cowlHalfWidthRatio: "",
  cowlHalfHeight: "m",
  wingThicknessRatio: "",
  strutChordRatio: "",
  strutRootRatio: "",
  strutReachRatio: "",
  strutRadius: "m",
  tailplaneSpanRatio: "",
  tailplaneChordRatio: "",
  tailplaneThicknessRatio: "",
  finRootRatio: "",
  finTipRatio: "",
  finThickness: "m",
  trackRatio: "",
  mainTyreRadius: "m",
  noseTyreRadius: "m",
  tyreWidth: "m",
  gearLegRadius: "m",
  spinnerRadius: "m",
  bladeChord: "m",
  bladeThickness: "m",
};
