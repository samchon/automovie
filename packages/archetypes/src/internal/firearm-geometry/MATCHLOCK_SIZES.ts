import type { IMatchlockSizes } from "./IMatchlockSizes";

/** Authored sizes and colors of a matchlock's lock. */
export const MATCHLOCK_SIZES: Readonly<IMatchlockSizes> = {
  side: 0.025,
  behind: 0.04,
  serpentine: 0.07,
  panSide: 0.02,
  panAhead: 0.02,
  pan: { width: 0.02, height: 0.008, depth: 0.03 },
  panRise: 0.005,
  arm: { width: 0.008, depth: 0.012 },
  thumb: 0.005,
  burn: { side: 0.002, up: 0.007 },
  cord: 0.004,
  tail: 0.05,
  sag: 0.02,
  cock: 40,
  steelColor: "#55595f",
  cordColor: "#3b2a1e",
};
