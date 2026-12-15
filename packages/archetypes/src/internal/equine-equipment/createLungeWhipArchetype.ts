import { AutoMovieArchetypeLungeWhip } from "../../animals/equine/AutoMovieArchetypeLungeWhip";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createLungeWhip } from "./createLungeWhip";

/**
 * A lunge whip: a handle at the butt and a long stock up `+Y`, the shaft a
 * handler points at a lunged equid's quarters.
 */
export function createLungeWhipArchetype(
  params: AutoMovieArchetypeLungeWhip.IParams = {},
): AutoMovieArchetype<AutoMovieArchetypeLungeWhip.Affordance, never> {
  return createLungeWhip(params);
}
