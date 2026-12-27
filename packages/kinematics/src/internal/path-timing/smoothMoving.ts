import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { averagePieces } from "./averagePieces";
import { scaleSeconds } from "./scaleSeconds";
import { smoothWindow } from "./smoothWindow";
import { softTracks } from "./softTracks";
import { sweepRun } from "./sweepRun";
import { windowedRun } from "./windowedRun";
import { worstReach } from "./worstReach";

/**
 * A fast course with a greatest change of acceleration, on a way that bends and with a
 * speed at an end.
 *
 * The fastest course without that limit covers the way without the half windows at both
 * ends, which are gone at the speeds that are there. Its mean over the window keeps the limit
 * on a straight way. The speeds at the ends forbid to stretch the time afterwards, so where
 * the way bends, the limits are lowered once by the share that was reached, and the course is
 * laid again. The nearer one of both counts. What it still exceeds is told where it is drawn.
 * No course is proven to be the fastest.
 */
export function smoothMoving(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
): IAutoMovieStagingResult<ITimingRun> {
  const { from, to, start, end }: ITimingStretch = stretch;
  const all: readonly ITimingTrack[] = softTracks(tracks, stretch, 1);
  // At the speeds of its ends the window passes half of the way at most.
  const window: number = Math.min(
    smoothWindow(all),
    (to - from) / (start + end),
  );
  const inner: ITimingStretch = {
    from: from + (start * window) / 2,
    to: to - (end * window) / 2,
    start,
    end,
  };
  const lay = (
    soft: readonly ITimingTrack[],
  ): IAutoMovieStagingResult<ILaid> => {
    const core: IAutoMovieStagingResult<ITimingRun> = sweepRun(soft, inner);
    if (!core.success) return core;
    const course: IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null> = core.value.draw(
      core.value.least,
    );
    return course.success
      ? {
          success: true,
          value: {
            core: core.value,
            reach: worstReach(
              averagePieces(course.value, stretch, window),
              tracks,
            ),
          },
        }
      : { ...course, value: null };
  };
  const factorOf = ({ reach }: ILaid): number => (reach === null
    ? 0
    : scaleSeconds(reach));
  const first: IAutoMovieStagingResult<ILaid> = lay(all);
  if (!first.success) return first;
  let best: ILaid = first.value;
  const { reach }: ILaid = best;
  if (reach !== null && factorOf(best) > 1 + DURATION_CLOSENESS) {
    // The speed goes with the root of the share of an acceleration.
    const share: number = reach.by === "speed"
      ? 1 / (reach.ratio * reach.ratio)
      : 1 / reach.ratio;
    const second: IAutoMovieStagingResult<ILaid> = lay(
      softTracks(tracks, stretch, share),
    );
    if (second.success && factorOf(second.value) < factorOf(best))
      best = second.value;
  }
  return {
    success: true,
    value: windowedRun(along, tracks, stretch, best.core, window),
  };
}

/** A course before it is averaged, with the worst limit that its mean reaches. */
interface ILaid {
  readonly core: ITimingRun;
  readonly reach: ITimingReach | null;
}
