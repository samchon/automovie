import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createHalter } from "./createHalter";

import { AutoMovieArchetypeHalter } from "../../animals/AutoMovieArchetypeHalter";

export function createHalterArchetype(
  head: AutoMovieArchetypeHalter.IHead,
  params: AutoMovieArchetypeHalter.IParams = {},
): AutoMovieArchetype<AutoMovieArchetypeHalter.Affordance, never> {
  return createHalter(head, params);
}
