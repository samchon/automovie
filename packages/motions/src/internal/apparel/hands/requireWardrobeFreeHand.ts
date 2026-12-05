
import type {
  AutoMovieHumanSide,
} from "@automovie/interface";

import { createWardrobeRefusal } from "./createWardrobeRefusal";

/**
 * Admit a hand that is free to work the closure.
 */
export function requireWardrobeFreeHand(
  side: AutoMovieHumanSide,
  held: string | undefined,
): void {
  if (held !== undefined)
    throw createWardrobeRefusal("side", side, "free the hand that works the zip");
}
