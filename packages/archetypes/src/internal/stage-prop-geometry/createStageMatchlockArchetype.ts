import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { declareMatchlock } from "../firearm-geometry/declareMatchlock";
import { declarePeriodGun } from "../firearm-geometry/declarePeriodGun";
import { STAGE_MATCHLOCK_PROFILE } from "./STAGE_MATCHLOCK_PROFILE";

/** Declare an inert matchlock silhouette for the screen. */
export function createStageMatchlockArchetype(
  params: AutoMovieArchetypeStageMatchlock.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageMatchlock.Affordance,
  AutoMovieArchetypeStageMatchlock.Dimension
> {
  const { overall, barrel } = STAGE_MATCHLOCK_PROFILE;
  return declarePeriodGun(
    STAGE_MATCHLOCK_PROFILE,
    declareMatchlock(overall - barrel),
    params.location,
    params.id ?? "stageMatchlock",
  );
}
