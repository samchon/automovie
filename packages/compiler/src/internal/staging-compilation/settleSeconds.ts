import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IAskedDuration } from "./IAskedDuration";
import type { IMoving } from "./IMoving";
import type { IPassState } from "./IPassState";
import type { IRetimed } from "./IRetimed";
import type { IRetiming } from "./IRetiming";
import type { ITimed } from "./ITimed";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { frameMotion } from "./frameMotion";

/** How often the poses of one step give new seconds. */
const ROUNDS: number = 2;

/** What asks for other seconds, as a report tells it. */
type Open = Omit<IAutoMovieStagingReportRound, "rounds">;

/** The time that a distance wants now. */
interface IWish {
  readonly duration: number;
  readonly seconds: number;
  readonly open: Open;
}

/**
 * Give the times that follow from the poses of a step the seconds that these poses ask for.
 *
 * A declared time that follows from a distance counts as that of its measured case before any
 * pose is known. The poses at the targets tell the distance, from the frame at the earlier moment
 * to its goal at the later one, so it is measured as soon as they are found, by the step that
 * comes last of those that move either of both. The ways of the joints between these poses have a
 * least time as well.
 *
 * New seconds move a target that moves with time, and with it the poses. So the times are asked
 * again while they still change, a counted number of times. A least time that a declared second
 * forbids is left out, and the check of the finished curves tells which limit is exceeded.
 *
 * @param pieces The movement through the targets of the step.
 * @param bounds The least times between moments, one for each pair.
 * @param solve Sets the times for a state.
 */
export function settleSeconds(
  timed: ITimed,
  state: IPassState,
  step: number,
  pieces: readonly IAutoMovieResolvedPieces[],
  bounds: readonly IAskedDuration[],
  solve: (state: IPassState) => IAutoMovieStagingResult<ITimed>,
): IAutoMovieStagingResult<IRetiming> {
  const { staging, schedule, steps } = timed;
  const { seconds } = schedule;
  const { stretches } = steps[step]!;
  const tolerance: number = staging.staging.tolerance.time;
  const wishes: IAutoMovieStagingResult<readonly IWish[]> = findWishes(timed, state, step, pieces);
  if (!wishes.success) return wishes;

  const name: string = `${stretches[0]!.body}/${stretches[0]!.from}`;
  const stored: readonly IAskedDuration[] = state.limits.get(name) ?? [];
  const isStored = ({ bound }: IAskedDuration): boolean =>
    stored.some((one) => isSamePair(one, bound) && Math.abs(one.bound.least - bound.least) <= tolerance);
  // One that holds by itself stays out, but one that made the time what it is must stay in.
  const needed: readonly IAskedDuration[] = bounds.filter(
    ({ bound }) => missingOf(bound) > tolerance || stored.some((one) => isSamePair(one, bound)),
  );
  if (wishes.value.length === 0 && needed.every(isStored)) return { success: true, value: { next: null, rounds: [] } };

  const key: string = `seconds/${name}`;
  const done: number = state.counts.get(key) ?? 0;
  if (done >= ROUNDS) {
    const short: readonly Open[] = needed.flatMap(({ bound }) => {
      const missing: number = missingOf(bound);
      if (missing <= tolerance || bound.limit === null) return [];
      return [{
        work: "seconds",
        bodies: [bound.limit.body],
        interval: { start: seconds[bound.from]!, end: seconds[bound.to]! },
        remains: { value: missing, unit: "s" },
      }];
    });
    const open: readonly Open[] = [...wishes.value.map((wish) => wish.open), ...short];
    return { success: true, value: { next: null, rounds: open.map((one) => ({ ...one, rounds: done })) } };
  }

  const changed: IPassState = {
    ...state,
    counts: new Map([...state.counts, [key, done + 1]]),
    wanted: [
      ...state.wanted.filter((one) => !wishes.value.some(({ duration }) => duration === one.duration)),
      ...wishes.value.map(({ duration, seconds: wanted }) => ({ duration, seconds: wanted })),
    ],
  };
  const retime = (limits: readonly IAskedDuration[]): IAutoMovieStagingResult<IRetimed> => {
    const next: IPassState = { ...changed, limits: new Map([...state.limits, [name, limits]]) };
    const times: IAutoMovieStagingResult<ITimed> = solve(next);
    return times.success ? { success: true, value: { type: "again", timed: times.value, state: next } } : times;
  };
  const all: IAutoMovieStagingResult<IRetimed> = retime(needed);
  if (all.success) return { success: true, value: { next: all.value, rounds: [] } };

  // One that a declared second forbids must not keep the others from their time.
  const without: IAutoMovieStagingResult<IRetimed> = retime([]);
  if (!without.success) return without;
  let next: IRetimed = without.value;
  let kept: readonly IAskedDuration[] = [];
  for (const one of needed.length === 1 ? [] : needed) {
    const trial: IAutoMovieStagingResult<IRetimed> = retime([...kept, one]);
    if (!trial.success) continue;
    next = trial.value;
    kept = [...kept, one];
  }
  // With the same bounds as before, the seconds are those that the movement already has.
  const isSame: boolean = wishes.value.length === 0 && kept.length === stored.length && kept.every(isStored);
  return { success: true, value: { next: isSame ? null : next, rounds: [] } };

  /** Seconds that are missing for a bound. */
  function missingOf({ from, to, least }: IAutoMovieResolvedDuration): number {
    return least - (seconds[to]! - seconds[from]!);
  }
}

function isSamePair({ bound }: IAskedDuration, { from, to }: IAutoMovieResolvedDuration): boolean {
  return bound.from === from && bound.to === to;
}

/** The times whose distance this step decides, where the wish is no longer the one that counts. */
function findWishes(
  timed: ITimed,
  state: IPassState,
  step: number,
  pieces: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<readonly IWish[]> {
  const { staging, schedule, steps } = timed;
  const { seconds } = schedule;
  const wishes: IWish[] = [];
  for (const [duration, { from, to, prefers }] of staging.durations.entries()) {
    if (prefers === null || typeof prefers === "number" || prefers.type !== "reach") continue;
    const [start, end]: readonly [number, number] = [seconds[from]!, seconds[to]!];
    // A moment that never comes has no distance.
    if (Number.isNaN(start) || Number.isNaN(end)) continue;
    if (lastStep(timed, prefers, start, end) !== step) continue;
    const gone: IAutoMovieStagingResult<number> = distanceOf(timed, pieces, prefers, start, end);
    if (!gone.success) return gone;
    const wish: number = prefers.seconds * AutoMovieGeometryMath.pow(gone.value / prefers.distance, prefers.power);
    const before: number = state.wanted.find((one) => one.duration === duration)?.seconds ?? prefers.seconds;
    if (Math.abs(wish - before) <= staging.staging.tolerance.time) continue;
    const bodies: readonly number[] = [...new Set([...bodiesOfFrame(prefers.frame), ...bodiesOfFrame(prefers.to)])];
    wishes.push({
      duration,
      seconds: wish,
      open: {
        work: "seconds",
        bodies: (bodies.length > 0 ? bodies : steps[step]!.stretches.map(({ body }) => body)).map((body) => staging.bodies[body]!.id),
        interval: { start, end },
        remains: { value: wish - before, unit: "s" },
      },
    });
  }
  return { success: true, value: wishes };
}

/** The last step that moves what the distance is read from, or the first one when none does. */
function lastStep(
  { schedule: { seconds }, steps }: ITimed,
  { frame, to }: IAutoMovieResolvedDuration.IReach,
  start: number,
  end: number,
): number {
  const moves = (index: number, bodies: readonly number[], second: number): boolean =>
    steps[index]!.stretches.some(
      (one) => bodies.includes(one.body) && seconds[one.from]! <= second && second <= seconds[one.to]!,
    );
  return Math.max(
    0,
    ...[...steps.keys()].filter((index) => moves(index, bodiesOfFrame(frame), start) || moves(index, bodiesOfFrame(to), end)),
  );
}

/** Metres from where the frame sets off to where its goal is when it arrives. */
function distanceOf(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { frame, to }: IAutoMovieResolvedDuration.IReach,
  start: number,
  end: number,
): IAutoMovieStagingResult<number> {
  const last: number = timed.schedule.seconds[1]!;
  const from: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [frame], start, start === last ? "left" : "right");
  if (!from.success) return from;
  const goal: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [to], end, end === 0 ? "right" : "left");
  if (!goal.success) return goal;
  return {
    success: true,
    value: AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.subtract(goal.value[0]!.at.position, from.value[0]!.at.position),
    ),
  };
}
