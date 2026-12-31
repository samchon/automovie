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
import { movingRun } from "./movingRun";
import { restRun } from "./restRun";

/**
 * Every duration of one stretch under the stated pace, or `null` beside the errors when no
 * course has that pace and these limits.
 *
 * @param stretch The whole way for a keyed pace, which holds its rests itself.
 * @param last Whether the way ends with it. A stated share belongs to that end alone.
 */
export function timeStretch(
  props: AutoMovieKinematicsPathTiming.IProps,
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
  last: boolean,
): IAutoMovieStagingResult<ITimingRun, ITimingRun | null> {
  const { along, pace, tolerance }: AutoMovieKinematicsPathTiming.IProps = props;
  const follow = (
    law: IAutoMovieStagingResult<ITimingLaw, ITimingLaw | null>,
  ): IAutoMovieStagingResult<ITimingRun, ITimingRun | null> => {
    if (law.success) return lawRun(along, tracks, law.value, tolerance);
    if (law.value === null) return { ...law, value: null };
    const run: IAutoMovieStagingResult<ITimingRun, ITimingRun | null> = lawRun(
      along,
      tracks,
      law.value,
      tolerance,
    );
    return {
      success: false,
      value: run.value,
      errors: [...law.errors, ...(run.success ? [] : run.errors)],
    };
  };
  switch (pace.type) {
    case "fastest": {
      const run: IAutoMovieStagingResult<ITimingRun> = fastestRun(
        along,
        tracks,
        stretch,
        tolerance,
      );
      if (!run.success) return run;
      const rests: boolean = stretch.start === 0 && stretch.end === 0;
      return {
        success: true,
        value: rests ? restRun(run.value) : movingRun(run.value, stretch),
      };
    }
    case "even":
      return follow(evenLaw(pace, stretch, tolerance));
    case "eased":
      return follow(
        easedLaw(
          last ? pace : { type: "eased", peak: pace.peak },
          stretch,
          tolerance,
        ),
      );
    case "damped":
      return follow(dampedLaw(pace, stretch, tolerance, tracks.length !== 0));
    case "keyed":
      return follow(keyedLaw(props));
  }
}
