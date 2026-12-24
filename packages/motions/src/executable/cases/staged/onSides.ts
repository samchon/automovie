import type { AutoMovieBodySide } from "@automovie/interface";

import type { handCase } from "./handCase";

/** The same hand on each of these sides, mirrored. Both when no side is named. */
export function onSides(hand: handCase.IHand, sides: readonly AutoMovieBodySide[] = ["left", "right"]): handCase.IStroke["hands"] {
  return Object.fromEntries(sides.map((side) => [side, hand]));
}
