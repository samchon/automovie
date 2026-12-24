import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { dampedLaw } from "./dampedLaw";
import { easedLaw } from "./easedLaw";
import { evenLaw } from "./evenLaw";
import { fastestRun } from "./fastestRun";
import { keyedLaw } from "./keyedLaw";
import { lawRun } from "./lawRun";
import { restRun } from "./restRun";

/**
 * Every duration of one stretch under the stated pace.
 *
 * @param stretch The whole way for a keyed pace, which holds its rests itself.
 * @param last Whether the way ends with it. A stated share belongs to that end alone.
 */
export function timeStretch(
  props: AutoMovieKinematicsPathTiming.IProps,
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
  last: boolean,
): IAutoMovieStagingResult<ITimingRun> {
  const { along, pace, tolerance }: AutoMovieKinematicsPathTiming.IProps = props;
  const follow = (law: IAutoMovieStagingResult<ITimingLaw>): IAutoMovieStagingResult<ITimingRun> =>
    law.success ? lawRun(along, tracks, law.value) : law;
  switch (pace.type) {
    case "fastest": {
      const run: IAutoMovieStagingResult<ITimingRun> = fastestRun(along, tracks, stretch);
      return run.success && stretch.start === 0 && stretch.end === 0 ? { success: true, value: restRun(run.value, tracks) } : run;
    }
    case "even":
      return follow(evenLaw(pace, stretch));
    case "eased":
      return follow(easedLaw(last ? pace : { type: "eased", peak: pace.peak }, stretch));
    case "damped":
      return follow(dampedLaw(pace, stretch, tolerance));
    case "keyed":
      return follow(keyedLaw(props));
  }
}
