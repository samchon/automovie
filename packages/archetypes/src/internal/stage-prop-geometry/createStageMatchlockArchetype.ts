import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { declareMatchlock } from "../firearm-geometry/declareMatchlock";
import { declarePeriodGun } from "../firearm-geometry/declarePeriodGun";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { STAGE_MATCHLOCK_PROFILE } from "./STAGE_MATCHLOCK_PROFILE";

/** Compile an inert matchlock silhouette for the screen. */
export function createStageMatchlockArchetype(
  params: AutoMovieArchetypeStageMatchlock.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeStageMatchlock.Affordance,
  AutoMovieArchetypeStageMatchlock.Dimension
> {
  const { overall, barrel } = STAGE_MATCHLOCK_PROFILE;
  return requireStockArchetype(
    AutoMovieArchetype.compile(
      declarePeriodGun(
        STAGE_MATCHLOCK_PROFILE,
        declareMatchlock(overall - barrel),
        params.id ?? "stageMatchlock",
      ),
    ),
  );
}
