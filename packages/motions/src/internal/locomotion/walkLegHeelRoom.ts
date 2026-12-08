import { WALK_LEG_ANKLE } from "./WALK_LEG_ANKLE";

/**
 * The room a planted foot's ankle keeps before its dorsal limit (`dorsal`,
 * less `ANKLE`) at a shank's lean and a pitch, degrees: what the heel rise
 * keeps.
 * Parameter lean: The shank's forward lean, degrees.
 * Parameter pitch: The foot's pitch, degrees, negative toes-down.
 * Parameter dorsal: The ankle's dorsal limit, degrees.
 * Returns: The room, degrees.
 */
export function walkLegHeelRoom(
  lean: number,
  pitch: number,
  dorsal: number,
): number {
  return -lean + dorsal - WALK_LEG_ANKLE - pitch;
}
