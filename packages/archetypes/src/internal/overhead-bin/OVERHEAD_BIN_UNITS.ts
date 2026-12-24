import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";

/** Metres for every bin length, degrees for its door, kilograms for its mass. */
export const OVERHEAD_BIN_UNITS: Readonly<
  Record<AutoMovieArchetypeOverheadBin.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  wall: "m",
  bulge: "m",
  cornerRadius: "m",
  doorTravel: "degrees",
  mountHeight: "m",
  latchWidth: "m",
  latchHeight: "m",
  latchDepth: "m",
  latchTravel: "m",
  latchEdge: "m",
  latchSeat: "m",
  latchReach: "m",
  mass: "kg",
};
