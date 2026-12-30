import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { MEASURE } from "../authored-measures/MEASURE";
import { MATCHLOCK_SIZES } from "../firearm-geometry/MATCHLOCK_SIZES";
import type { IStagePeriodGunPartBuild } from "../stage-prop-geometry/IStagePeriodGunPartBuild";
import { STAGE_MATCHLOCK_PROFILE } from "../stage-prop-geometry/STAGE_MATCHLOCK_PROFILE";
import { declarePeriodGunPart } from "./declarePeriodGunPart";
import { matchlockPieces } from "./matchlockPieces";
import { periodGunSizes } from "./periodGunSizes";

/** A matchlock gun with its serpentine, its match and its trigger. */
export function declareMatchlockPart(
  params: AutoMovieArchetypeStageMatchlock.IPartParams,
): IAutoMoviePartAssembly {
  const sized = periodGunSizes(STAGE_MATCHLOCK_PROFILE.sizes, params);
  const build: IStagePeriodGunPartBuild = { ...STAGE_MATCHLOCK_PROFILE.build, ...params.build };
  return declarePeriodGunPart(
    sized,
    build,
    matchlockPieces(
      { ...MATCHLOCK_SIZES, ...params.lock },
      MEASURE.less(sized.size.length, sized.size.barrel),
      MEASURE.times(build.release, build.triggerTravel),
    ),
  );
}
