import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { MATCHLOCK_SIZES } from "../firearm-geometry/MATCHLOCK_SIZES";
import { declareMatchlock } from "../firearm-geometry/declareMatchlock";
import { declarePeriodGun } from "../firearm-geometry/declarePeriodGun";
import { LONG_GUN_TRIGGER } from "../stage-mechanisms/LONG_GUN_TRIGGER";
import { STAGE_MATCHLOCK_PROFILE } from "./STAGE_MATCHLOCK_PROFILE";

/** Declare an inert matchlock for the screen. */
export function createStageMatchlockArchetype(
  params: AutoMovieArchetypeStageMatchlock.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageMatchlock.Affordance,
  AutoMovieArchetypeStageMatchlock.Dimension
> {
  const sizes = params.sizes ?? STAGE_MATCHLOCK_PROFILE.sizes;
  const build = { ...STAGE_MATCHLOCK_PROFILE.build, ...params.build };
  return declarePeriodGun(
    STAGE_MATCHLOCK_PROFILE.name,
    sizes,
    build,
    declareMatchlock(
      sizes.overall - sizes.barrel,
      { ...MATCHLOCK_SIZES, ...params.lock },
      build.release * LONG_GUN_TRIGGER,
    ),
    params.location,
    params.id ?? "stageMatchlock",
  );
}
