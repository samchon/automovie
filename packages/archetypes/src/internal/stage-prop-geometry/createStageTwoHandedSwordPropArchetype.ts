import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildStageBladeConstruction } from "./buildStageBladeConstruction";

import { AutoMovieArchetypeStageTwoHandedSwordProp } from "../../props/AutoMovieArchetypeStageTwoHandedSwordProp";

/** Padded two-handed sword silhouette. */
export function createStageTwoHandedSwordPropArchetype(
  params: AutoMovieArchetypeStageTwoHandedSwordProp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageTwoHandedSwordProp.Affordance,
  AutoMovieArchetypeStageTwoHandedSwordProp.Dimension
> {
  return buildStageBladeConstruction(
    "longsword",
    params,
    seed,
    true,
    (builder, { gripLength, guardRadius, guardDepth }) => {
      builder.rod(
        "guard",
        guardDepth,
        AutoMovieEngineVector3.create(-guardRadius, gripLength, 0),
        AutoMovieEngineVector3.create(guardRadius, gripLength, 0),
        { color: "#6f6687", round: true },
      );
    },
  );
}
