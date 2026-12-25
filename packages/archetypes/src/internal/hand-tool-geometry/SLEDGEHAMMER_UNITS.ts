import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";

/** Each sledgehammer dimension's unit. */
export const SLEDGEHAMMER_UNITS: Readonly<
  Record<AutoMovieArchetypeSledgehammer.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  headWidth: "m",
  headHeight: "m",
  droop: "m",
  eye: "m",
  tipWidth: "m",
  tipHeight: "m",
  handleDiameter: "m",
  headMass: "kg",
  mass: "kg",
};
