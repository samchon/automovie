import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { loosePieces } from "./loosePieces";
import { refuseLongTime } from "./refuseLongTime";

/**
 * Every duration of a stretch on which no course keeps the limits and the pace.
 *
 * Without a stated time it takes that of an even change from the speed at the begin to the
 * one at the end, which asks for the least acceleration.
 */
export function looseRun(
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
): ITimingRun {
  const speeds: number = stretch.start + stretch.end;
  return {
    least: 0,
    proven: 0,
    free: speeds > 0 ? (2 * (stretch.to - stretch.from)) / speeds : 0,
    most: null,
    tight: null,
    draw: (duration: number): IAutoMovieStagingResult<ITimingPieces> => ({
      success: true,
      value: loosePieces(tracks, stretch, duration),
    }),
    refuse: (duration: number): IAutoMovieStagingResult<never> =>
      refuseLongTime(duration, Infinity),
  };
}
