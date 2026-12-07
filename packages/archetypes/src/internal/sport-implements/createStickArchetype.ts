import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeStick } from "../../sport/AutoMovieArchetypeStick";
import { STICK_PRODUCERS } from "./STICK_PRODUCERS";

/** Reads a saved stick recipe using its canonical producer. */
export function createStickArchetype(
  params: AutoMovieArchetypeStick.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const kind: AutoMovieArchetypeStick.Kind = params.kind;
  return STICK_PRODUCERS[kind](params, seed);
}
