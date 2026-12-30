import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IPercussionLockSizes } from "../firearm-geometry/IPercussionLockSizes";
import { PERCUSSION_LOCK_SIZES } from "../firearm-geometry/PERCUSSION_LOCK_SIZES";
import type { IStagePeriodGunPartBuild } from "../stage-prop-geometry/IStagePeriodGunPartBuild";
import { STAGE_PERCUSSION_RIFLE_PROFILE } from "../stage-prop-geometry/STAGE_PERCUSSION_RIFLE_PROFILE";
import { declarePeriodGunPart } from "./declarePeriodGunPart";
import { percussionLockPieces } from "./percussionLockPieces";
import { periodGunSizes } from "./periodGunSizes";
import { ramrodPieces } from "./ramrodPieces";

const { less, plus, times } = MEASURE;

/** A percussion rifle with its side hammer, its ramrod and its trigger. */
export function declarePercussionRiflePart(
  params: AutoMovieArchetypeStagePercussionRifle.IPartParams,
): IAutoMoviePartAssembly {
  const sized = periodGunSizes(STAGE_PERCUSSION_RIFLE_PROFILE.sizes, params);
  const build: IStagePeriodGunPartBuild = {
    ...STAGE_PERCUSSION_RIFLE_PROFILE.build,
    ...params.build,
  };
  const lock: Readonly<IPercussionLockSizes> = { ...PERCUSSION_LOCK_SIZES, ...params.lock };
  const { length, barrel } = sized.size;
  const clear = plus(lock.rod, lock.play);
  // The pipe's wall is let into the barrel by half, and the rod reaches its plug.
  const below = plus(build.radius, clear, times(0.5, lock.pipe));
  const reach = less(barrel, build.plug);
  const ramrod = ramrodPieces(
    {
      y: times(-1, below),
      z: length,
      radius: lock.rod,
      length: reach,
      travel: less(reach, lock.pipeBack),
      free: lock.pipeBack,
    },
    { radius: plus(clear, lock.pipe), bore: clear, length: lock.pipeLength },
    { pipe: less(length, plus(lock.pipeBack, times(0.5, lock.pipeLength))) },
  );
  const { pieces, moves, sites, couplings } = percussionLockPieces(
    lock,
    less(length, barrel),
    params.cap ?? false,
    MEASURE.times(build.release, build.triggerTravel),
  );
  return declarePeriodGunPart(
    sized,
    build,
    {
      pieces: { ...pieces, ...ramrod.pieces },
      moves: { ...moves, ...ramrod.moves },
      sites: { ...sites, ...ramrod.sites },
      couplings,
    },
    { radius: clear, below },
  );
}
