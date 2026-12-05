import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { StageTokenConstruction } from "./StageTokenConstruction";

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
  return StageTokenConstruction("ball", params, seed, (builder, d, model) =>
    stageTokenSphere(builder, d, "ball", model),
  );
}
