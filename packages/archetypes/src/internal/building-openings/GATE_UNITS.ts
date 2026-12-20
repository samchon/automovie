import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";

/** Metres for physical gate dimensions and kilograms for mass. */
export const GATE_UNITS: Readonly<
  Record<AutoMovieArchetypeGate.Dimension, AutoMovieModelUnit>
> = {
  passage: "m",
  width: "m",
  height: "m",
  length: "m",
  barrier: "m",
  reach: "m",
  arm: "m",
  wing: "m",
  mass: "kg",
};
