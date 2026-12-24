import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { easedLaw } from "./easedLaw";
import { evenLaw } from "./evenLaw";
import { fastestRun } from "./fastestRun";
import { lawRun } from "./lawRun";

/**
 * Every duration of one stretch under the stated pace.
 *
 * @param last Whether the way ends with it. A stated share belongs to that end alone.
 */
export function timeStretch(
  { along, pace }: AutoMovieKinematicsPathTiming.IProps,
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
  last: boolean,
): IAutoMovieStagingResult<ITimingRun> {
  if (pace.type === "eased" || pace.type === "even") {
    const law: IAutoMovieStagingResult<ITimingLaw> = pace.type === "even"
      ? evenLaw(pace, stretch)
      : easedLaw(last ? pace : { type: "eased", peak: pace.peak }, stretch);
    return law.success ? lawRun(along, tracks, law.value) : law;
  }
  return fastestRun(along, tracks, stretch);
}
