import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";

/** Metres for every bin length and kilograms for its mass. */
export const OVERHEAD_BIN_UNITS: Readonly<
  Record<AutoMovieArchetypeOverheadBin.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  wall: "m",
  mountHeight: "m",
  latchWidth: "m",
  latchHeight: "m",
  latchDepth: "m",
  latchTravel: "m",
  latchRise: "m",
  mass: "kg",
};
