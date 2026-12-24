import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { averagePieces } from "./averagePieces";
import { refuseLongTime } from "./refuseLongTime";
import { scaleSeconds } from "./scaleSeconds";
import { smoothWindow } from "./smoothWindow";
import { softTracks } from "./softTracks";
import { stretchPieces } from "./stretchPieces";
import { sweepRun } from "./sweepRun";
import { worstReach } from "./worstReach";

/**
 * A fast course from rest to rest with a greatest change of acceleration, on a way that
 * bends.
 *
 * The fastest course without that limit is averaged over the window after which a straight
 * way keeps it. Then its time is stretched once by the worst limit, which only scales the
 * course. No course is proven to be the fastest. The run draws that course alone, and
 * `restRun` the longer ones.
 */
export function smoothRest(
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
): IAutoMovieStagingResult<ITimingRun> {
  const soft: readonly ITimingTrack[] = softTracks(tracks, stretch, 1);
  const core: IAutoMovieStagingResult<ITimingRun> = sweepRun(soft, stretch);
  if (!core.success) return core;
  const { least: quick, draw }: ITimingRun = core.value;
  const course: IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null> = draw(
    quick,
  );
  if (!course.success) return { ...course, value: null };
  const mean: ITimingPieces = averagePieces(
    course.value,
    stretch,
    smoothWindow(soft),
  );
  const worst: ITimingReach | null = worstReach(mean, tracks);
  const factor: number = worst === null ? 1 : scaleSeconds(worst);
  const pieces: ITimingPieces = stretchPieces(mean, factor);
  const least: number = pieces.times[pieces.times.length - 1];
  return {
    success: true,
    value: {
      least,
      proven: 0,
      free: least,
      most: null,
      tight: worst === null ? null : { track: worst.track, by: worst.by },
      draw: (): IAutoMovieStagingResult<ITimingPieces> => ({
        success: true,
        value: pieces,
      }),
      refuse: (duration: number): IAutoMovieStagingResult<never> =>
        refuseLongTime(duration, Infinity),
    },
  };
}
