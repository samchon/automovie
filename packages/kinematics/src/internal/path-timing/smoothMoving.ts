import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { averagePieces } from "./averagePieces";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";
import { scaleSeconds } from "./scaleSeconds";
import { softTracks } from "./softTracks";
import { sweepRun } from "./sweepRun";
import { windowedRun } from "./windowedRun";
import { worstReach } from "./worstReach";

/** Number of shares of the limits that are tried, from 1 on, each the root of one half of the one before. */
const SHARES = 8;

/** Windows that are tried, over the one after which a straight way keeps its limit of the change. */
const WINDOWS: readonly number[] = [0.5, 0.71, 1.001, 1.41, 2, 2.8];

/**
 * A fast course with a greatest change of acceleration, on a way that bends and with a
 * speed at an end.
 *
 * The speeds at the ends forbid to stretch the time afterwards. So the fastest course
 * without that limit gets lower limits until its mean over a window keeps all of them. It
 * covers the way without the half windows at both ends, which are gone at the speeds that
 * are there. No course is proven to be the fastest.
 */
export function smoothMoving(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
): IAutoMovieStagingResult<ITimingRun> {
  const { from, to, start, end }: ITimingStretch = stretch;
  let refused: IAutoMovieStagingResult<never> | null = null;
  let nearest: ITimingReach | null = null;
  let part: number = 1;
  for (let step: number = 0; step < SHARES; ++step) {
    const soft: readonly ITimingTrack[] = softTracks(tracks, stretch, part);
    const unit: number = soft.reduce(
      (most: number, { gain, braking, jerk }: ITimingTrack): number => (jerk < Infinity
        ? Math.max(most, (gain + braking) / jerk)
        : most),
      0,
    );
    let best: { readonly run: ITimingRun; readonly window: number } | null = null;
    for (const share of WINDOWS) {
      const window: number = unit * share;
      const inner: ITimingStretch = {
        from: from + (start * window) / 2,
        to: to - (end * window) / 2,
        start,
        end,
      };
      if (inner.from >= inner.to) continue;
      const core: IAutoMovieStagingResult<ITimingRun> = sweepRun(soft, inner);
      if (!core.success) {
        refused ??= core;
        continue;
      }
      const run: ITimingRun = core.value;
      if (best !== null && run.least + window >= best.run.least + best.window)
        continue;
      const course: IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null> = run.draw(
        run.least,
      );
      if (!course.success) return { ...course, value: null };
      const reach: ITimingReach | null = worstReach(
        averagePieces(course.value, stretch, window),
        tracks,
      );
      if (reach === null || scaleSeconds(reach) <= 1 + DURATION_CLOSENESS)
        best = { run, window };
      else if (nearest === null || reach.ratio < nearest.ratio) nearest = reach;
    }
    if (best !== null)
      return { success: true, value: windowedRun(along, tracks, stretch, best.run, best.window) };
    part *= Math.SQRT1_2;
  }
  if (nearest === null && refused !== null) return refused;
  return refusePath({
    kind: "undecided",
    value: nearest?.ratio ?? null,
    expected: "A way and speeds at its ends for which a course within the limit of the change of acceleration is found",
    reason: nearest === null
      ? "The speeds at the ends pass the whole way before the acceleration can change within its limit."
      : `The best course that was found exceeds ${sayLimit(along, nearest.track, nearest.by)} by a factor of ${Number(nearest.ratio.toPrecision(6))}.`,
    fix: "State lower speeds at the ends, a longer way or a greater limit of the change of acceleration.",
  });
}
