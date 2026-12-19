import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { declarePercussionLock } from "../firearm-geometry/declarePercussionLock";
import { declarePeriodGun } from "../firearm-geometry/declarePeriodGun";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { STAGE_PERCUSSION_RIFLE_PROFILE } from "./STAGE_PERCUSSION_RIFLE_PROFILE";

/** Compile an inert percussion rifle silhouette for the screen. */
export function createStagePercussionRifleArchetype(
  params: AutoMovieArchetypeStagePercussionRifle.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeStagePercussionRifle.Affordance,
  AutoMovieArchetypeStagePercussionRifle.Dimension
> {
  const { overall, barrel } = STAGE_PERCUSSION_RIFLE_PROFILE;
  return requireStockArchetype(
    AutoMovieArchetype.compile(
      declarePeriodGun(
        STAGE_PERCUSSION_RIFLE_PROFILE,
        declarePercussionLock(overall - barrel),
        params.id ?? "stagePercussionRifle",
      ),
    ),
  );
}
