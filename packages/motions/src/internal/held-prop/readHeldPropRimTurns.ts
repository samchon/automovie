import type { AutoMovieHumanSide } from "@automovie/interface";

import { HUMAN_HELD_PROP_SIDES } from "./HUMAN_HELD_PROP_SIDES";

/**
 * The rim's sides in the order a hand tries them: `SIDES` for the right hand
 * and their mirror for the left. A turn is measured in the hand's own frame
 * from its facing toward `normal x facing`, and a left hand's frame is the
 * right's mirrored, where that cross product points the other way: one list
 * for both hands had the left hand try the mirror of -45 where the right
 * tries 45, so of two sides that hold the vessel alike the two hands took
 * sides that are not each other's mirror.
 */
export function readHeldPropRimTurns(
  side: AutoMovieHumanSide,
): readonly number[] {
  return side === "right"
    ? HUMAN_HELD_PROP_SIDES
    : HUMAN_HELD_PROP_SIDES.map((turn: number): number => (turn === 0
        ? 0
        : -turn));
}
