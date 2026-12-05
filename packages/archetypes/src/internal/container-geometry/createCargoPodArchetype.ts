import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { mountedPodScenicContainerConstruction } from "./mountedPodScenicContainerConstruction";

import { AutoMovieArchetypeCargoPod } from "../../props/AutoMovieArchetypeCargoPod";

/** Build a cargo pod with a bottom centre at the model origin. */
export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCargoPod.Affordance,
  AutoMovieArchetypeCargoPod.Dimension
> {
  return mountedPodScenicContainerConstruction(params, seed);
}
