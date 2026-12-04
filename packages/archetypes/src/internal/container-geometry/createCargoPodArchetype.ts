import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { mountedPod } from "./ScenicContainerConstruction";

import { AutoMovieArchetypeCargoPod } from "../../props/AutoMovieArchetypeCargoPod";

export function createCargoPodArchetype(
  params: AutoMovieArchetypeCargoPod.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCargoPod.Affordance,
  AutoMovieArchetypeCargoPod.Dimension
> {
  return mountedPod(params, seed);
}
