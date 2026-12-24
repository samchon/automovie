import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";

/** Each polearm dimension's unit. */
export const POLEARM_UNITS: Readonly<
  Record<AutoMovieArchetypePolearm.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  headLength: "m",
  headWidth: "m",
  headMass: "kg",
  diameter: "m",
  mass: "kg",
  headThickness: "m",
  socketLength: "m",
  socketShare: "",
  neckWidth: "m",
  bladeWidest: "m",
  pointWidth: "m",
  gripHeight: "m",
  gripLength: "m",
};
