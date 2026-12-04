import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createLungeWhip } from "./createLungeWhip";

import { AutoMovieArchetypeLungeWhip } from "../../animals/AutoMovieArchetypeLungeWhip";

export function createLungeWhipArchetype(
  params: AutoMovieArchetypeLungeWhip.IParams = {},
): AutoMovieArchetype<AutoMovieArchetypeLungeWhip.Affordance, never> {
  return createLungeWhip(params);
}
