import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { declarePercussionLock } from "../firearm-geometry/declarePercussionLock";
import { declarePeriodGun } from "../firearm-geometry/declarePeriodGun";
import { STAGE_PERCUSSION_RIFLE_PROFILE } from "./STAGE_PERCUSSION_RIFLE_PROFILE";

/** Declare an inert percussion rifle silhouette for the screen. */
export function createStagePercussionRifleArchetype(
  params: AutoMovieArchetypeStagePercussionRifle.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStagePercussionRifle.Affordance,
  AutoMovieArchetypeStagePercussionRifle.Dimension
> {
  const { overall, barrel } = STAGE_PERCUSSION_RIFLE_PROFILE;
  return declarePeriodGun(
    STAGE_PERCUSSION_RIFLE_PROFILE,
    declarePercussionLock(overall - barrel),
    params.location,
    params.id ?? "stagePercussionRifle",
  );
}
