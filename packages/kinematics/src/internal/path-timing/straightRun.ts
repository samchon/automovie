import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import { fastStraight } from "./fastStraight";
import { profileRun } from "./profileRun";
import { slowStraight } from "./slowStraight";

/** The fastest pace under constant limits, with every longer duration. */
export function straightRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  limits: IStraightLimits,
  stretch: ITimingStretch,
  paint: (profile: ITimingProfile) => IAutoMovieStagingResult<ITimingPieces>,
  tolerance: number = 1e-6,
): IAutoMovieStagingResult<ITimingRun> {
  const fast: IAutoMovieStagingResult<ITimingProfile> = fastStraight(
    along,
    limits,
    stretch,
  );
  if (!fast.success) return fast;
  return {
    success: true,
    value: profileRun(
      fast.value,
      stretch.start === 0 && stretch.end === 0 ? null : slowStraight(limits, stretch),
      true,
      paint,
      tolerance,
    ),
  };
}
