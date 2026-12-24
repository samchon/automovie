import type { IRailCarriageSizes } from "./IRailCarriageSizes";

/** Authored thicknesses and interior sizes of the rail carriage. */
export const RAIL_CARRIAGE_SIZES: Readonly<IRailCarriageSizes> = {
  coupler: 0.35,
  doorHeight: 2.03,
  wall: 0.04,
  // The landing strip extends far enough inboard for a boarding stance.
  threshold: 0.36,
  seatDepth: 0.42,
  seatBack: 0.48,
};
