import type { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";

/** One authored layout, not measured from any aircraft or carriage. */
export const OVERHEAD_BIN_REFERENCE: Readonly<
  Record<AutoMovieArchetypeOverheadBin.Dimension, number>
> = {
  width: 1.0,
  height: 0.35,
  depth: 0.55,
  wall: 0.02,
  mountHeight: 1.75,
  latchWidth: 0.12,
  latchHeight: 0.03,
  latchDepth: 0.012,
  latchTravel: 0.006,
  latchRise: 0.03,
  mass: 9,
};
