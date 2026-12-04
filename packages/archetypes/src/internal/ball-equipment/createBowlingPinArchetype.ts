import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createBowlingPin } from "./createBowlingPin";

import type { AutoMovieArchetypeBowlingPin } from "../../sport/AutoMovieArchetypeBowlingPin";

export function createBowlingPinArchetype(
  params: AutoMovieArchetypeBowlingPin.ICreateParams = {},
  seed?: number,
): AutoMovieArchetype<"base" | "belly", "mass"> {
  return createBowlingPin(params, seed);
}
