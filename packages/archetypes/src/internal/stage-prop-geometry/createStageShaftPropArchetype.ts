import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildStageShaftConstruction } from "./buildStageShaftConstruction";

import { AutoMovieArchetypeStageShaftProp } from "../../props/AutoMovieArchetypeStageShaftProp";

/** Padded shaft stage prop. */
export function createStageShaftPropArchetype(
  params: AutoMovieArchetypeStageShaftProp.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageShaftProp.Affordance,
  AutoMovieArchetypeStageShaftProp.Dimension
> {
  const kind: AutoMovieArchetypeStageShaftProp.Kind = params.kind;
  return buildStageShaftConstruction(
    kind,
    params,
    seed,
    0.8,
    (builder, height) => {
      const radius: number = (kind === "shuo" ? 0.052 : 0.027) * height;
      const lower: number = (kind === "shuo" ? 0.68 : 0.78) * height;
      builder.rod(
        "ornament",
        radius,
        AutoMovieEngineVector3.create(0, lower, 0),
        AutoMovieEngineVector3.create(0, height - radius, 0),
        {
          color: "#968ccc",
          round: true,
        },
      );
      if (kind === "halberd")
        builder.rod(
          "sideOrnament",
          0.058 * height,
          AutoMovieEngineVector3.create(0, 0.83 * height, 0),
          AutoMovieEngineVector3.create(0.15 * height, 0.8 * height, 0),
          { color: "#bca6df", round: true },
        );
    },
  );
}
