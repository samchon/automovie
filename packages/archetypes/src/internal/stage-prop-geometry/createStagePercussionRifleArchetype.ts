import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { dressModel } from "../detail-forms/dressModel";
import { PERCUSSION_LOCK_SIZES } from "../firearm-geometry/PERCUSSION_LOCK_SIZES";
import { PERIOD_GUN_DRESS } from "../firearm-geometry/PERIOD_GUN_DRESS";
import { declarePercussionLock } from "../firearm-geometry/declarePercussionLock";
import { declarePeriodGun } from "../firearm-geometry/declarePeriodGun";
import { STAGE_PERCUSSION_RIFLE_COLORS } from "./STAGE_PERCUSSION_RIFLE_COLORS";
import { STAGE_PERCUSSION_RIFLE_PROFILE } from "./STAGE_PERCUSSION_RIFLE_PROFILE";

/** Declare an inert percussion rifle for the screen. */
export function createStagePercussionRifleArchetype(
  params: AutoMovieArchetypeStagePercussionRifle.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStagePercussionRifle.Affordance,
  AutoMovieArchetypeStagePercussionRifle.Dimension
> {
  const sizes = params.sizes ?? STAGE_PERCUSSION_RIFLE_PROFILE.sizes;
  const build = { ...STAGE_PERCUSSION_RIFLE_PROFILE.build, ...params.build };
  const lock = { ...PERCUSSION_LOCK_SIZES, ...params.lock };
  const colors = { ...STAGE_PERCUSSION_RIFLE_COLORS, ...params.colors };
  // The pipe's wall is let into the barrel by half, and the rod reaches its plug.
  const below: number = build.radius + lock.rod + lock.play + 0.5 * lock.pipe;
  return dressModel(
    declarePeriodGun(
      STAGE_PERCUSSION_RIFLE_PROFILE.name,
      sizes,
      build,
      colors,
      declarePercussionLock(
        sizes.overall - sizes.barrel,
        lock,
        colors,
        { length: sizes.barrel - build.plug, below },
        params.cap ?? false,
        build.release * build.triggerTravel,
      ),
      params.location,
      params.id ?? "stagePercussionRifle",
      { radius: lock.rod + lock.play, below },
    ),
    params.detail,
    PERIOD_GUN_DRESS,
  );
}
