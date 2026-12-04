import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { StageTokenConstruction } from "./StageTokenConstruction";

import { stageTokenSphere } from "./stageTokenSphere";

import { AutoMovieArchetypeStageStoneProp } from "../../weapons/AutoMovieArchetypeStageStoneProp";

/** Stage stone silhouette. */
export function createStageStonePropArchetype(
  params: AutoMovieArchetypeStageStoneProp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageStoneProp.Affordance,
  AutoMovieArchetypeStageStoneProp.Dimension
> {
  return StageTokenConstruction("stone", params, seed, (builder, d, model) =>
    stageTokenSphere(builder, d, "stone", model),
  );
}
