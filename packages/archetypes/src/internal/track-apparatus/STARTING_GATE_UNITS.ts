import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";

/** Each starting gate dimension's unit. */
export const STARTING_GATE_UNITS: Readonly<
  Record<AutoMovieArchetypeStartingGate.Dimension, AutoMovieModelUnit>
> = {
  stalls: "",
  pitch: "m",
  depth: "m",
  height: "m",
  doorHeight: "m",
  doorFoot: "m",
  partition: "m",
  leafThickness: "m",
  swing: "degrees",
  mass: "kg",
};
