import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createHalter } from "./createHalter";

import { AutoMovieArchetypeHalter } from "../../animals/AutoMovieArchetypeHalter";

/**
 * A halter fitted to one equid's head: a crown loop behind the poll, a noseband
 * loop round the nose and a cheek strap down each side between them.
 */
export function createHalterArchetype(
  head: AutoMovieArchetypeHalter.IHead,
  params: AutoMovieArchetypeHalter.IParams = {},
): AutoMovieArchetype<AutoMovieArchetypeHalter.Affordance, never> {
  return createHalter(head, params);
}
