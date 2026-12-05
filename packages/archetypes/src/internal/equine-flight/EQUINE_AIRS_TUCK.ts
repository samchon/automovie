import type { EquineAirsTuck as Tuck } from "./EquineAirsTuck";
import type { EquineAirsTurns } from "./EquineAirsTurns";

/**
 * Folded limbs' joint turns in the air, degrees, shoulder or hip first,
 * positive swinging the distal end back: authored poses.
 */
export const EQUINE_AIRS_TUCK: Readonly<Record<Tuck, EquineAirsTurns>> = {
  fore: [-40, -10, 100, 20],
  hind: [-25, 20, -60, 30],
  kick: [45, -10, 20, 10],
};
