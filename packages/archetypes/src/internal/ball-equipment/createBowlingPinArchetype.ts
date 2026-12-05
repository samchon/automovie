import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createBowlingPin } from "./createBowlingPin";

import type { AutoMovieArchetypeBowlingPin } from "../../sport/AutoMovieArchetypeBowlingPin";

/**
 * A ten-pin bowling pin standing at its own base origin, so ten independent
 * instances can move after a hit.
 */
export function createBowlingPinArchetype(
  params: AutoMovieArchetypeBowlingPin.ICreateParams = {},
  seed?: number,
): AutoMovieArchetype<"base" | "belly", "mass"> {
  return createBowlingPin(params, seed);
}
