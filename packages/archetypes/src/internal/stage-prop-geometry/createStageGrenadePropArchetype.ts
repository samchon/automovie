import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ProjectileRecipe } from "./ProjectileRecipe";

import { StageTokenConstruction } from "./StageTokenConstruction";

import { stageTokenSphere } from "./stageTokenSphere";

import { AutoMovieArchetypeStageGrenadeProp } from "../../weapons/AutoMovieArchetypeStageGrenadeProp";

/** Rounded period stage silhouette. */
export function createStageGrenadePropArchetype(
  params: AutoMovieArchetypeStageGrenadeProp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageGrenadeProp.Affordance,
  AutoMovieArchetypeStageGrenadeProp.Dimension
> {
  return StageTokenConstruction(
    "grenade",
    params,
    seed,
    (builder, d, model) => {
      const top: number = d.length!;
      builder.rod(
        "fuze",
        d.diameter! * ProjectileRecipe.FUZE,
        AutoMovieEngineVector3.create(0, d.diameter!, 0),
        AutoMovieEngineVector3.create(0, top, 0),
        { color: "#3f4a3a" },
      );
      return stageTokenSphere(builder, d, "grenade", model);
    },
  );
}
