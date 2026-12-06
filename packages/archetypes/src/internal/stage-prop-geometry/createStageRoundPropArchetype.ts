import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildStageTokenConstruction } from "./buildStageTokenConstruction";

import { stageTokenSphere } from "./stageTokenSphere";

import { AutoMovieArchetypeStageRoundProp } from "../../weapons/AutoMovieArchetypeStageRoundProp";

/** Heavy round display silhouette. */
export function createStageRoundPropArchetype(
  params: AutoMovieArchetypeStageRoundProp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageRoundProp.Affordance,
  AutoMovieArchetypeStageRoundProp.Dimension
> {
  return buildStageTokenConstruction(
    "roundShot",
    params,
    seed,
    (builder, d, model) => stageTokenSphere(builder, d, "roundShot", model),
  );
}
