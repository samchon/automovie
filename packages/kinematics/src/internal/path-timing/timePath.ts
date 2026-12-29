import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { unrollPieces } from "../motion-addition/unrollPieces";
import type { stagedFinding } from "../staged-motion/stagedFinding";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import { PLACE_ROUNDING } from "./PLACE_ROUNDING";
import { boundTracks } from "./boundTracks";
import { checkPace } from "./checkPace";
import { findCorners } from "./findCorners";
import { forwardPieces } from "./forwardPieces";
import { joinTiming } from "./joinTiming";
import { looseRun } from "./looseRun";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";
import { shareDuration } from "./shareDuration";
import { shortenRuns } from "./shortenRuns";
import { timeStretch } from "./timeStretch";

/**
 * Time a way: cut it where it rests, find the durations of each stretch, divide the
 * stated one among them and join the timings.
 *
 * A keyed way is one stretch, because its marks tell the seconds on both sides of a rest.
 * What cannot be had is told, and the way is timed all the same: a stretch on which no course
 * keeps the pace and the limits goes forward without them.
 */
export function timePath(
  given: AutoMovieKinematicsPathTiming.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming, AutoMovieKinematicsPathTiming.ITiming | null> {
  const { start, end, duration, marks, tolerance }: AutoMovieKinematicsPathTiming.IProps = given;
  const told: ReturnType<typeof stagedFinding>[] = [...checkPace(given)];
  const toldReasons: Set<string> = new Set(told.map(({ reason }) => reason));
  // Several stretches may tell the same.
  const tell = (errors: readonly ReturnType<typeof stagedFinding>[]): void => {
    for (const error of errors) {
      if (toldReasons.has(error.reason)) continue;
      toldReasons.add(error.reason);
      told.push(error);
    }
  };
  const keyed: boolean = given.pace.type === "keyed" || marks.length > 0;
  const pace: AutoMovieKinematicsPathTiming.IProps["pace"] = keyed
    ? { type: "keyed" }
    : given.pace;
  const along: readonly AutoMovieKinematicsPathTiming.ITrack[] = !given.along.some(({ curve }) => curve.repeats)
    ? given.along
    : given.along.map(
    (
      track: AutoMovieKinematicsPathTiming.ITrack,
    ): AutoMovieKinematicsPathTiming.ITrack =>
      track.curve.repeats !== undefined
        ? { ...track, curve: unrollPieces(track.curve) }
        : track,
  );

  const moves = ({ at }: AutoMovieKinematicsPathTiming.IRest): boolean => (at <= 0 &&
    start > 0) ||
    (at >= 1 &&
    end > 0);
  const stated: readonly AutoMovieKinematicsPathTiming.IRest[] = given.rests.filter(
    (rest): boolean => !moves(rest),
  );
  const moving: number | undefined = given.rests.find(moves)?.at;
  if (moving !== undefined)
    tell(refusePath({
      kind: "conflict",
      value: moving,
      expected: "No speed where the way rests",
      reason: `The way rests at its ${moving <= 0 ? "begin" : "end"} and a speed is stated there too. It keeps the speed and does not rest.`,
      fix: "Leave out the rest or the speed.",
    }).errors);
  const corners: readonly number[] = findCorners(
    along,
    stated,
    given.angle === undefined
      ? LEAST_CORNER
      : AutoMovieGeometryMath.radians(given.angle),
  );
  if (corners.length > 0)
    tell(refusePath({
      kind: "conflict",
      value: corners[0],
      expected: "A way without a corner, or a rest at each",
      reason: `The way has a corner at parameter ${corners.slice(0, 3).map((corner: number): number => Number(corner.toPrecision(6))).join(", ")}${corners.length > 3 ? ` and ${corners.length - 3} more` : ""} and states no rest there, so its speed would jump. It is played with a halt at each.`,
      fix: "Round the corner or let the way rest at it.",
    }).errors);
  const rests: readonly AutoMovieKinematicsPathTiming.IRest[] = corners.length === 0
    ? stated
    : [...stated, ...corners.map((
      at: number,
    ): AutoMovieKinematicsPathTiming.IRest => ({ at, seconds: 0 }))].sort(
        (a, b): number => a.at - b.at,
      );
  const props: AutoMovieKinematicsPathTiming.IProps = {
    ...given,
    along,
    pace,
    rests,
  };
  // A fastest pace beside marks still states the limits of the way.
  const { tracks, told: unbound }: ReturnType<typeof boundTracks> = boundTracks(
    { along, pace: given.pace, rests },
    keyed,
  );
  tell(unbound);

  const pauses: readonly AutoMovieKinematicsPathTiming.IRest[] = keyed
    ? []
    : rests;
  const cuts: number[] = [
    0,
    ...pauses.map(({ at }): number => at).filter((at: number): boolean => at > 0 && at < 1),
    1,
  ];
  const stretches: ITimingStretch[] = cuts.slice(1).map(
    (to: number, at: number): ITimingStretch => ({
      from: cuts[at],
      to,
      start: at === 0 ? start : 0,
      end: at === cuts.length - 2 ? end : 0,
    }),
  );
  const runs: readonly ITimingRun[] = stretches.map(
    (stretch: ITimingStretch, at: number): ITimingRun => {
      const run: IAutoMovieStagingResult<ITimingRun, ITimingRun | null> = timeStretch(
        props,
        tracks,
        stretch,
        at === stretches.length - 1,
      );
      if (!run.success) tell(run.errors);
      return run.value ?? looseRun(stretch);
    },
  );

  const waits: number = pauses.reduce(
    (sum: number, { seconds }): number => sum + seconds,
    0,
  );
  // Behind the last mark a keyed way takes any time, when no limit says otherwise.
  const loose: boolean = runs.some(({ free }: ITimingRun): boolean => free === 0) ||
    (keyed &&
      tracks.length === 0 &&
      !marks.some(({ at }): boolean => at >= 1 - PLACE_ROUNDING));
  if (duration === null && loose) {
    if (told.length === 0)
      tell(refusePath({
        kind: "missing",
        value: null,
        expected: "A duration, or a limit for something that moves along the way",
        reason: "Nothing that moves along the way has a limit and no duration is stated, so any time would do.",
        fix: "State the seconds, or limits in the pace or in the rig.",
      }).errors);
    return { success: false, value: null, errors: told };
  }
  const sumOf = (secondsOf: (run: ITimingRun) => number): number =>
    runs.reduce(
      (sum: number, run: ITimingRun): number => sum + secondsOf(run),
      waits,
    );
  const least: number = sumOf((run: ITimingRun): number => run.least);
  const most: number | null = runs.some(
    (run: ITimingRun): boolean => run.most === null,
  )
    ? null
    : sumOf((run: ITimingRun): number => run.most ?? 0);
  const asked: number = duration ??
    sumOf((run: ITimingRun): number => run.free);
  const lengths: readonly number[] = stretches.map(
    ({ from, to }: ITimingStretch): number => to - from,
  );

  const tight: ITimingRun["tight"] = runs.find((run: ITimingRun): boolean => run.tight !== null)?.tight ??
    null;
  const short: boolean = asked < least - tolerance || asked <= waits;
  const long: boolean = most !== null && asked > most + tolerance;
  if (short) {
    const proven: number = sumOf((run: ITimingRun): number => run.proven);
    const seconds: number = Number(least.toPrecision(6));
    const under: string = tight === null
      ? ""
      : ` under ${sayLimit(along, tight.track, tight.by)}`;
    tell(refusePath({
      kind: asked < proven || asked <= waits ? "missed" : "undecided",
      value: asked,
      expected: least > 0 ? `At least ${seconds} s` : "More than 0 s",
      reason: asked < proven || asked <= waits
        ? `The way needs ${least > waits ? "" : "more than "}${seconds} s${under}, and ${Number(asked.toPrecision(6))} s are stated.`
        : `The shortest course that was found${under} takes ${seconds} s, and ${Number(asked.toPrecision(6))} s are stated. Whether a shorter one keeps all limits is not known.`,
      fix: "State a longer time, a shorter way or greater limits.",
    }).errors);
  }
  // In no time there is no course.
  if (asked <= 0) return { success: false, value: null, errors: told };
  // What is too long belongs to the first stretch. The others have their greatest time.
  if (long) {
    const [first]: readonly ITimingRun[] = runs;
    const refused: IAutoMovieStagingResult<never> = first.refuse(
      asked - (most ?? 0) + (first.most ?? 0),
    );
    if (!refused.success) tell(refused.errors);
  }

  const fastest: boolean = !short && asked <= least;
  // The admissible duration and the declared clock serve different purposes.
  // A stretch with one admissible time and no intervening marks or rests has
  // no time to divide. Drawing it at a recovered limit instead can leave a
  // separate interval between the way and its stated end.
  const fixed: boolean = duration !== null &&
    !keyed &&
    runs.length === 1 &&
    waits === 0 &&
    least === most;
  const divide = (): ReturnType<typeof shortenRuns> => {
    if (fixed) return { parts: [asked], kept: 1 };
    if (short) return shortenRuns(runs, lengths, waits, asked);
    const parts: number[] = duration === null || fastest
      ? runs.map((run: ITimingRun): number =>
          duration === null ? run.free : run.least,
        )
      : shareDuration(
          runs,
          lengths,
          (long ? asked : Math.min(most ?? Infinity, asked)) - waits,
        );
    if (long) parts[0] += asked - (most ?? 0);
    return { parts, kept: 1 };
  };
  const { parts, kept }: ReturnType<typeof shortenRuns> = divide();
  const drawn: readonly ITimingPieces[] = runs.map(
    (run: ITimingRun, at: number): ITimingPieces => {
      const pieces: IAutoMovieStagingResult<ITimingPieces, ITimingPieces | null> = run.draw(
        parts[at],
      );
      if (pieces.success) return pieces.value;
      tell(pieces.errors);
      return pieces.value ?? forwardPieces(stretches[at], parts[at]);
    },
  );
  const stands: readonly AutoMovieKinematicsPathTiming.IRest[] = pauses.map(
    ({ at, seconds }): AutoMovieKinematicsPathTiming.IRest => ({
      at,
      seconds: kept * seconds,
    }),
  );
  const value: AutoMovieKinematicsPathTiming.ITiming = joinTiming(
    drawn,
    stands,
    fastest && !fixed ? null : least,
    most,
    tight,
  );
  if (told.length > 0) return { success: false, value, errors: told };
  // A longer time is divided in proportion to the least ones where each stretch has its own.
  const scales: boolean = duration === null && !keyed && waits === 0 &&
    runs.every((run: ITimingRun): boolean => run.scales === true && run.most === null && run.free === run.least);
  return { success: true, value: scales ? { ...value, scales } : value };
}

/** Turn at one place that is no corner when none is stated, radians: the tolerance of an angle past its range. */
const LEAST_CORNER = 0.001;
