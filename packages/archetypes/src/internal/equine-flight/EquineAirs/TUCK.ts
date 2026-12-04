import type { IEquineAirsTuck as Tuck } from "./IEquineAirsTuck";
import type { Turns } from "./Turns";

/**
 * Folded limbs' joint turns in the air, degrees, shoulder or hip first,
 * positive swinging the distal end back: authored poses.
 */
export const TUCK: Readonly<Record<Tuck, Turns>> = {
  fore: [-40, -10, 100, 20],
  hind: [-25, 20, -60, 30],
  kick: [45, -10, 20, 10],
};
