import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { StageTokenConstruction } from "./StageTokenConstruction";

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
  return StageTokenConstruction(
    "roundShot",
    params,
    seed,
    (builder, d, model) => stageTokenSphere(builder, d, "roundShot", model),
  );
}
