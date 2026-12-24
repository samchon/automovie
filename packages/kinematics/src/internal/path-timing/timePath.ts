import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { unrollPieces } from "../motion-addition/unrollPieces";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { PLACE_ROUNDING } from "./PLACE_ROUNDING";
import { checkPace } from "./checkPace";
import { findBend } from "./findBend";
import { findCorner } from "./findCorner";
import { findStand } from "./findStand";
import { isOneLength } from "./isOneLength";
import { joinTiming } from "./joinTiming";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";
import { shareDuration } from "./shareDuration";
import { timeStretch } from "./timeStretch";
import { timingTracks } from "./timingTracks";

/**
 * Time a way: cut it where it rests, find the durations of each stretch, divide the
 * stated one among them and join the timings.
 *
 * A keyed way is one stretch, because its marks tell the seconds on both sides of a rest.
 */
export function timePath(
  given: AutoMovieKinematicsPathTiming.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> {
  const wrong = checkPace(given);
  if (wrong.length > 0) return { success: false, value: null, errors: wrong };
  const props: AutoMovieKinematicsPathTiming.IProps = {
    ...given,
    along: given.along.map((track: AutoMovieKinematicsPathTiming.ITrack): AutoMovieKinematicsPathTiming.ITrack => ({
      ...track,
      curve: unrollPieces(track.curve),
    })),
  };
  const { along, pace, start, end, duration, marks, rests, tolerance }: AutoMovieKinematicsPathTiming.IProps = props;
  const corner: number | null = findCorner(along, rests);
  if (corner !== null)
    return refusePath({
      kind: "conflict",
      value: corner,
      expected: "A way without a corner, or a rest at each",
      reason: `The way has a corner at parameter ${Number(corner.toPrecision(6))} and does not rest there, so its speed would jump.`,
      fix: "Round the corner or let the way rest at it.",
    });
  const moving: number | undefined = rests.find(({ at }): boolean => (at <= 0 && start > 0) || (at >= 1 && end > 0))?.at;
  if (moving !== undefined)
    return refusePath({
      kind: "conflict",
      value: moving,
      expected: "No speed where the way rests",
      reason: `The way rests at its ${moving <= 0 ? "begin" : "end"} and a speed is stated there too.`,
      fix: "Leave out the rest or the speed.",
    });
  const tracks: readonly ITimingTrack[] = timingTracks(props);
  const stand: number | null = findStand(tracks);
  if (stand !== null)
    return refusePath({
      kind: "conflict",
      value: stand,
      expected: "A way that goes on wherever its parameter does",
      reason: `The way stands still near parameter ${Number(stand.toPrecision(6))} while its parameter goes on, so its limits bound nothing there.`,
      fix: "Lay the way over its own length and state the rest.",
    });

  // The fastest pace of one length alone is laid over that length, where no bend counts.
  if (!(pace.type === "fastest" && isOneLength(tracks, 0, 1)))
    for (const track of tracks) {
      const { index, jerk }: ITimingTrack = track;
      const bend: number | null = jerk === Infinity ? null : findBend(track, rests);
      if (bend !== null)
        return refusePath({
          kind: "conflict",
          value: bend,
          expected: `A bend without a jump, or no limit for ${sayLimit(along, index, "jerk")}`,
          reason: `The bend of curve ${index} jumps at parameter ${Number(bend.toPrecision(6))}, so its acceleration jumps there at any speed and no change of it is bounded.`,
          fix: "Leave out the limit, let the way rest there, or lay the curve without the jump.",
        });
    }

  const keyed: boolean = pace.type === "keyed";
  const pauses: readonly AutoMovieKinematicsPathTiming.IRest[] = keyed ? [] : rests;
  const cuts: number[] = [0, ...pauses.map(({ at }): number => at).filter((at: number): boolean => at > 0 && at < 1), 1];
  const stretches: ITimingStretch[] = cuts.slice(1).map((to: number, at: number): ITimingStretch => ({
    from: cuts[at],
    to,
    start: at === 0 ? start : 0,
    end: at === cuts.length - 2 ? end : 0,
  }));
  const runs: ITimingRun[] = [];
  for (const [at, stretch] of stretches.entries()) {
    const run: IAutoMovieStagingResult<ITimingRun> = timeStretch(props, tracks, stretch, at === stretches.length - 1);
    if (!run.success) return run;
    runs.push(run.value);
  }
  // Behind the last mark a keyed way takes any time, when no limit says otherwise.
  const loose: boolean = keyed
    ? tracks.length === 0 && !marks.some(({ at }): boolean => at >= 1 - PLACE_ROUNDING)
    : runs.some((run: ITimingRun): boolean => run.least === 0);
  if (duration === null && loose)
    return refusePath({
      kind: "missing",
      value: null,
      expected: "A duration, or a limit for something that moves along the way",
      reason: "Nothing that moves along the way has a limit and no duration is stated, so any time would do.",
      fix: "State the seconds, or limits in the pace or in the rig.",
    });
  const waits: number = pauses.reduce((sum: number, { seconds }): number => sum + seconds, 0);
  const least: number = runs.reduce((sum: number, run: ITimingRun): number => sum + run.least, waits);
  const most: number | null = runs.reduce(
    (sum: number | null, run: ITimingRun): number | null => (sum === null || run.most === null ? null : sum + run.most),
    waits,
  );
  const asked: number = duration ?? least;
  if (asked < least - tolerance) {
    const tight: ITimingRun["tight"] = runs.find((run: ITimingRun): boolean => run.tight !== null)?.tight ?? null;
    return refusePath({
      kind: "missed",
      value: asked,
      expected: `At least ${Number(least.toPrecision(6))} s`,
      reason: `The way needs ${Number(least.toPrecision(6))} s${tight === null ? "" : ` under ${sayLimit(along, tight.track, tight.by)}`}, and ${Number(asked.toPrecision(6))} s are stated.`,
      fix: "State a longer time, a shorter way or greater limits.",
    });
  }
  if (most !== null && asked > most + tolerance) {
    // What is too long belongs to the first stretch. The others have their greatest time.
    const [first]: readonly ITimingRun[] = runs;
    return first.refuse(asked - most + (first.most ?? 0));
  }
  const fastest: boolean = asked <= least;
  const parts: readonly number[] = fastest
    ? runs.map((run: ITimingRun): number => run.least)
    : shareDuration(
      runs,
      stretches.map(({ from, to }: ITimingStretch): number => to - from),
      Math.min(most ?? Infinity, asked) - waits,
    );
  const drawn: ITimingPieces[] = [];
  for (const [at, run] of runs.entries()) {
    const pieces: IAutoMovieStagingResult<ITimingPieces> = run.draw(parts[at]);
    if (!pieces.success) return pieces;
    drawn.push(pieces.value);
  }
  return { success: true, value: joinTiming(drawn, pauses, fastest ? null : least, most) };
}
