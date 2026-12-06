import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildStageTokenConstruction } from "./buildStageTokenConstruction";

import { stageTokenSphere } from "./stageTokenSphere";

import { AutoMovieArchetypeStageBallProp } from "../../weapons/AutoMovieArchetypeStageBallProp";

/** Small round display token. */
export function createStageBallPropArchetype(
  params: AutoMovieArchetypeStageBallProp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageBallProp.Affordance,
  AutoMovieArchetypeStageBallProp.Dimension
> {
  return buildStageTokenConstruction("ball", params, seed, (builder, d, model) =>
    stageTokenSphere(builder, d, "ball", model),
  );
}
