import type { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";

/** One layout. Its sizes are estimates that an author can state over. */
export const OVERHEAD_BIN_REFERENCE: Readonly<
  Record<AutoMovieArchetypeOverheadBin.AuthoredDimension, number>
> = {
  width: 1.0,
  height: 0.38,
  depth: 0.5,
  wall: 0.015,
  bulge: 0.09,
  cornerRadius: 0.06,
  doorTravel: 100,
  mountHeight: 1.7,
  latchWidth: 0.12,
  latchHeight: 0.035,
  latchDepth: 0.008,
  latchTravel: 0.005,
  mass: 9,
};
