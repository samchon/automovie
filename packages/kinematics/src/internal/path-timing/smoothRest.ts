import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { averagePieces } from "./averagePieces";
import { limitedSpans } from "./limitedSpans";
import { refuseLongTime } from "./refuseLongTime";
import { scaleSeconds } from "./scaleSeconds";
import { softTracks } from "./softTracks";
import { stretchPieces } from "./stretchPieces";
import { sweepRun } from "./sweepRun";
import { worstReach } from "./worstReach";

/** Shortest window that is tried, a share of the time without the limit. */
const SHORTEST_WINDOW = 1 / 200;

/**
 * A fast course from rest to rest with a greatest change of acceleration, on a way that
 * bends.
 *
 * The fastest course without that limit is averaged over a window. Then its time is
 * stretched until every limit is kept, which only scales the course. The window is the
 * one after which the whole takes the least time. No course is proven to be the fastest.
 * The run draws that course alone, and `restRun` the longer ones.
 */
export function smoothRest(
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
): IAutoMovieStagingResult<ITimingRun> {
  const core: IAutoMovieStagingResult<ITimingRun> = sweepRun(
    softTracks(tracks, stretch, 1),
    stretch,
  );
  if (!core.success) return core;
  const { least: quick, draw }: ITimingRun = core.value;
  const course: IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null> = draw(
    quick,
  );
  if (!course.success) return { ...course, value: null };
  const windowAt = (share: number): number => quick *
    SHORTEST_WINDOW *
    AutoMovieGeometryMath.pow(WINDOWS, share);
  const meanAt = (
    window: number,
  ): Pick<ITimingPieces, "times" | "coefficients"> => averagePieces(
    course.value,
    stretch,
    window,
  );
  const factorOf = (reach: ITimingReach | null): number => (reach === null
    ? 0
    : scaleSeconds(reach));
  const window: number = windowAt(AutoMovieGeometryMath.bracketedMinimum(
    (share: number): number => (quick + windowAt(share)) * factorOf(worstReach(meanAt(windowAt(share)), tracks)), 0, 1, WINDOW_TOLERANCE,
  ).at);
  const mean: Pick<ITimingPieces, "times" | "coefficients"> = meanAt(window);
  const worst: ITimingReach | null = worstReach(mean, tracks);
  const factor: number = factorOf(worst);
  const least: number = (quick + window) * factor;
  return {
    success: true,
    value: {
      least,
      proven: 0,
      free: least,
      most: null,
      tight: worst === null ? null : { track: worst.track, by: worst.by },
      draw: (): IAutoMovieStagingResult<ITimingPieces> => {
        const pieces: Pick<ITimingPieces, "times" | "coefficients"> = stretchPieces(
          mean,
          factor,
        );
        return {
          success: true,
          value: { ...pieces, limited: limitedSpans(pieces, tracks) },
        };
      },
      refuse: (duration: number): IAutoMovieStagingResult<never> =>
        refuseLongTime(duration, Infinity),
    },
  };
}

/** Longest window that is tried, over the shortest one. */
const WINDOWS = 400;

/** Width to which the window is found, a share of the logarithm of all windows. */
const WINDOW_TOLERANCE = 0.01;
