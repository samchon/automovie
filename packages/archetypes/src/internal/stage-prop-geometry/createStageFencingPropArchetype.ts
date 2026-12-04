import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import {
  StageBladeConstruction,
  roundGuard,
  type IProfile,
} from "./StageBladeConstruction";

import { StageFencingPropRecipe } from "./StageFencingPropRecipe";

import { AutoMovieArchetypeStageFencingProp } from "../../props/AutoMovieArchetypeStageFencingProp";

/** Padded fencing stage prop. */
export function createStageFencingPropArchetype(
  params: AutoMovieArchetypeStageFencingProp.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageFencingProp.Affordance,
  AutoMovieArchetypeStageFencingProp.Dimension
> {
  const kind: AutoMovieArchetypeStageFencingProp.Kind = params.kind;
  return StageBladeConstruction(
    kind,
    params,
    seed,
    false,
    (builder, profile) => {
      roundGuard(builder, profile);
      if (kind === "sabre") {
        const {
          gripLength,
          guardRadius,
          guardDepth,
        }: IProfile = profile;
        builder.rod(
          "guardBow",
          guardDepth,
          AutoMovieEngineVector3.create(guardRadius * 0.82, gripLength, 0),
          AutoMovieEngineVector3.create(guardRadius * 0.45, guardDepth, 0),
          { color: "#6f6687", round: true },
        );
      }
    },
    kind === "sabre" ? StageFencingPropRecipe.SABRE_EDGE : undefined,
  );
}
