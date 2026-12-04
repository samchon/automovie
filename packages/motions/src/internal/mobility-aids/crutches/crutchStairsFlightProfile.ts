import type { ICrutchHeldLegStep } from "./crutchHeldLeg";
import type { ICrutchStairsFlightClimb } from "./ICrutchStairsFlightClimb";
import type { ICrutchStairsFlightMove } from "./ICrutchStairsFlightMove";

/*
 * The flight's profile along its climb: the entry floor, then each tread from
 * its nosing on, each a riser above (going up) or below (going down) the one
 * before.
 * Parameter climb: The climb.
 * Parameter ground: The entry floor's height, world metres.
 * Returns: The levels, nearest first, each from where it begins ahead of the
 * toes' start.
 */
export function crutchStairsFlightProfile(
  climb: ICrutchStairsFlightClimb,
  ground: number,
): ICrutchHeldLegStep[] {
  return [
    { from: -Infinity, height: ground },
    ...climb.moves.map(
      (_: ICrutchStairsFlightMove, i: number): ICrutchHeldLegStep => ({
        from: climb.start + i * climb.tread,
        height: ground + climb.sign * (i + 1) * climb.riser,
      }),
    ),
  ];
}
