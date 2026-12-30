import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { dressModel } from "../detail-forms/dressModel";
import { MATCHLOCK_SIZES } from "../firearm-geometry/MATCHLOCK_SIZES";
import { PERIOD_GUN_DRESS } from "../firearm-geometry/PERIOD_GUN_DRESS";
import { declareMatchlock } from "../firearm-geometry/declareMatchlock";
import { declarePeriodGun } from "../firearm-geometry/declarePeriodGun";
import { STAGE_MATCHLOCK_COLORS } from "./STAGE_MATCHLOCK_COLORS";
import { STAGE_MATCHLOCK_PROFILE } from "./STAGE_MATCHLOCK_PROFILE";

type Dimension = AutoMovieArchetypeStageMatchlock.Dimension;

/** Declare an inert matchlock for the screen. */
export function createStageMatchlockArchetype(
  params: AutoMovieArchetypeStageMatchlock.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageMatchlock.Affordance,
  AutoMovieArchetypeStageMatchlock.Dimension
> {
  const sizes = params.sizes ?? STAGE_MATCHLOCK_PROFILE.sizes;
  const build = { ...STAGE_MATCHLOCK_PROFILE.build, ...params.build };
  const colors = { ...STAGE_MATCHLOCK_COLORS, ...params.colors };
  const barrel = quantity<Dimension>("barrel");
  return dressModel(
    declarePeriodGun(
      STAGE_MATCHLOCK_PROFILE.name,
      sizes,
      build,
      colors,
      declareMatchlock(
        difference<Dimension>(quantity<Dimension>("length"), barrel),
        { ...MATCHLOCK_SIZES, ...params.lock },
        colors,
        scaled<Dimension>(build.release, build.triggerTravel),
      ),
      params.location,
      params.id ?? "stageMatchlock",
    ),
    params.detail,
    PERIOD_GUN_DRESS,
  );
}
