import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import { isSameSeconds } from "../schedule-setting/isSameSeconds";
import { markFound } from "../schedule-setting/markFound";
import type { IPassState } from "./IPassState";
import type { IRetiming } from "./IRetiming";
import type { ITimed } from "./ITimed";

/**
 * Give the times that follow from the poses of a step the seconds that these poses ask for.
 *
 * A declared time that follows from a distance counts as that of its measured case before any
 * pose is known. The poses at the targets tell the distance, from the frame at the earlier moment
 * to its goal at the later one, so it is measured as soon as they are found, by the step that
 * comes last of those that move either of both. The ways of the joints between these poses have a
 * least time as well, and a flight between two of them has the one that its fall gives.
 *
 * New seconds move a target that moves with time, and with it the poses. So the times are asked
 * again while they still change, a counted number of times. A least time that a declared second
 * forbids gives way there, and the check of the finished curves tells which limit is exceeded. Where
 * no second changes for what was asked, the movement goes on as it is.
 *
 * @param pieces The movement through the targets of the step.
 * @param bounds The times between moments, with one entry of each kind for each pair.
 * @param solve Sets the times for a state, or `null` when the seconds stay as they are.
 */
export function settleSeconds(
  timed: ITimed,
  state: IPassState,
  step: number,
  pieces: readonly IAutoMovieResolvedPieces[],
  bounds: readonly IAskedDuration[],
  solve: ((state: IPassState) => IAutoMovieStagingResult<ITimed>) | null,
): IAutoMovieStagingResult<IRetiming> {
  if (solve === null)
    return { success: true, value: { next: null, rounds: [] } };
  const { staging, schedule, steps } = timed;
  const { seconds } = schedule;
  const { stretches } = steps[step]!;
  const tolerance: number = staging.staging.tolerance.time;
  const wishes: IAutoMovieStagingResult<readonly IWish[]> = findWishes(
    timed,
    state,
    step,
    pieces,
  );
  if (!wishes.success) return wishes;

  const name: string = `${stretches[0]!.body}/${stretches[0]!.from}`;
  const stored: readonly IAskedDuration[] = state.limits.get(name) ?? [];
  const isNear = (
    one: IAutoMovieResolvedDuration["prefers"],
    other: IAutoMovieResolvedDuration["prefers"],
  ): boolean =>
    one === other ||
      (typeof one === "number" &&
      typeof other === "number" &&
      Math.abs(one - other) <= tolerance);
  const isStored = ({ bound }: IAskedDuration): boolean =>
    stored.some(
      (one) => isSamePair(one, bound) && isNear(one.bound.least, bound.least) && isNear(one.bound.most, bound.most) && isNear(one.bound.prefers, bound.prefers),
    );
  // One that holds by itself stays out, but one that made the time what it is must stay in.
  const needed: readonly IAskedDuration[] = bounds.filter(
    ({ bound }) => Math.abs(missingOf(bound)) > tolerance || stored.some((
      one,
    ) => isSamePair(one, bound)),
  );
  if (wishes.value.length === 0 && needed.every(isStored))
    return { success: true, value: { next: null, rounds: [] } };

  const key: string = `seconds/${name}`;
  const done: number = state.counts.get(key) ?? 0;
  if (done >= ROUNDS) {
    const short: readonly Open[] = needed.flatMap((one) => {
      const { bound } = one;
      // A wished time that was asked for and did not come gave way to what the author states.
      const missing: number = missingOf(isStored(one) ? { ...bound, prefers: null } : bound);
      if (Math.abs(missing) <= tolerance) return [];
      return [{
        work: "seconds",
        bodies: bound.limit === null ? stretches.map(({ body }) => staging.bodies[body]!.id) : [bound.limit.body],
        interval: { start: seconds[bound.from]!, end: seconds[bound.to]! },
        remains: { value: missing, unit: "s" },
      }];
    });
    const open: readonly Open[] = [
      ...wishes.value.map((wish) => wish.open),
      ...short,
    ];
    return {
      success: true,
      value: {
        next: null,
        rounds: open.map((one) => ({ ...one, rounds: done })),
      },
    };
  }

  const next: IPassState = {
    ...state,
    limits: new Map([...state.limits, [name, markFound(state, needed, stored)]]),
    counts: new Map([...state.counts, [key, done + 1]]),
    wanted: [
      ...state.wanted.filter((one) => !wishes.value.some(({ duration }) => duration === one.duration)),
      ...wishes.value.map(({ duration, seconds: wanted }) => ({ duration, seconds: wanted })),
    ],
  };
  const times: IAutoMovieStagingResult<ITimed> = solve(next);
  // Without other seconds the poses would be found again as they are.
  const isChanged: boolean = times.success &&
    !isSameSeconds(seconds, times.value.schedule.seconds, tolerance);
  return {
    success: true,
    value: {
      next: times.success && isChanged
        ? { type: "again", timed: times.value, state: next }
        : null,
      rounds: [],
    },
  };

  /** Seconds that are missing for a bound, below zero for those that are too many. */
  function missingOf(
    { from, to, least, most, prefers }: IAutoMovieResolvedDuration,
  ): number {
    const length: number = seconds[to]! - seconds[from]!;
    if (length < least) return least - length;
    if (length > most) return most - length;
    return typeof prefers === "number" ? prefers - length : 0;
  }
}

/**
 * How often the poses of one step give new seconds. ASSUMED: the first poses tell the distance within what
 * the goal moves meanwhile, and what is still missing is told.
 */
const ROUNDS: number = 1;

/** What asks for other seconds, as a report tells it. */
type Open = Omit<IAutoMovieStagingReportRound, "rounds">;

/** The time that a distance wants now. */
interface IWish {
  readonly duration: number;
  readonly seconds: number;
  readonly open: Open;
}

/** Whether two bounds are of one kind between the same moments. A limit bounds, and a fall wishes. */
function isSamePair(
  { bound }: IAskedDuration,
  { from, to, limit }: IAutoMovieResolvedDuration,
): boolean {
  return bound.from === from &&
    bound.to === to &&
    (bound.limit ===
    null) === (limit ===
    null);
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
    if (
      prefers === null ||
      typeof prefers === "number" ||
      prefers.type !== "reach"
    )
      continue;
    const [start, end]: readonly [number, number] = [
      seconds[from]!,
      seconds[to]!,
    ];
    // A moment that never comes has no distance.
    if (Number.isNaN(start) || Number.isNaN(end)) continue;
    if (lastStep(timed, prefers, start, end) !== step) continue;
    const gone: IAutoMovieStagingResult<number> = distanceOf(
      timed,
      pieces,
      prefers,
      start,
      end,
    );
    if (!gone.success) return gone;
    const wish: number = prefers.seconds *
      AutoMovieGeometryMath.pow(gone.value / prefers.distance, prefers.power);
    const before: number = state.wanted.find((one) => one.duration === duration)?.seconds ??
      prefers.seconds;
    if (Math.abs(wish - before) <= staging.staging.tolerance.time) continue;
    const bodies: readonly number[] = [
      ...new Set([...bodiesOfFrame(prefers.frame), ...bodiesOfFrame(prefers.to)]),
    ];
    wishes.push({
      duration,
      seconds: wish,
      open: {
        work: "seconds",
        bodies: (bodies.length > 0 ? bodies : steps[step]!.stretches.map((
          { body },
        ) => body)).map(
          (body) => staging.bodies[body]!.id,
        ),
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
  const moves = (
    index: number,
    bodies: readonly number[],
    second: number,
  ): boolean =>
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
  const from: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    [frame],
    start,
    start === last ? "left" : "right",
  );
  if (!from.success) return from;
  const goal: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    [to],
    end,
    end === 0 ? "right" : "left",
  );
  if (!goal.success) return goal;
  return {
    success: true,
    value: AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.subtract(
        goal.value[0]!.at.position,
        from.value[0]!.at.position,
      ),
    ),
  };
}
