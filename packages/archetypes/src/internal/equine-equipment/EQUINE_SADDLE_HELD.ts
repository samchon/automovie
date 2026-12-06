import type { IEquineSaddleHeld } from "./IEquineSaddleHeld";

/**
 * The length of strap a hand closes on, metres, for a rein and for the lead
 * rope: a hand's breadth and a half, and two; estimates, no source read gives
 * them.
 */
export const EQUINE_SADDLE_HELD: Readonly<IEquineSaddleHeld> = {
  rein: 0.2,
  lead: 0.3,
};
