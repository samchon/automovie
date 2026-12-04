import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import {
  StageBladeConstruction,
  roundGuard,
  type IProfile,
} from "./StageBladeConstruction";

import { StagePracticeSwordPropRecipe } from "./StagePracticeSwordPropRecipe";

import { AutoMovieArchetypeStagePracticeSwordProp } from "../../props/AutoMovieArchetypeStagePracticeSwordProp";

/** Padded practice sword silhouette. */
export function createStagePracticeSwordPropArchetype(
  params: AutoMovieArchetypeStagePracticeSwordProp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStagePracticeSwordProp.Affordance,
  AutoMovieArchetypeStagePracticeSwordProp.Dimension
> {
  return StageBladeConstruction(
    "shinai",
    params,
    seed,
    true,
    (builder, profile) => {
      roundGuard(builder, profile);
      const { length, shaftRadius }: IProfile =
        profile;
      builder.rod(
        "binding",
        shaftRadius + 0.003,
        AutoMovieEngineVector3.create(0, 0.74 * length, 0),
        AutoMovieEngineVector3.create(0, 0.77 * length, 0),
        { color: "#fff0b2" },
      );
    },
    StagePracticeSwordPropRecipe.EDGE,
  );
}
