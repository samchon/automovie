import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { bowlVesselConstruction } from "./bowlVesselConstruction";

import { AutoMovieArchetypeBowl } from "../../props/AutoMovieArchetypeBowl";

/** Build an open ceramic bowl resting on its floor at model Y zero. */
export function createBowlArchetype(
  params: AutoMovieArchetypeBowl.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBowl.Affordance,
  AutoMovieArchetypeBowl.Dimension
> {
  return bowlVesselConstruction(params, seed);
}
