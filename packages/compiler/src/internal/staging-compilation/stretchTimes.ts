import type {
  IAutoMovieResolvedViolation,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IAskedDuration } from "./IAskedDuration";
import type { IPassState } from "./IPassState";
import type { IRetimed } from "./IRetimed";
import type { ITimed } from "./ITimed";
import { needsTime } from "./needsTime";
import { stretchPhases } from "./stretchPhases";

/** How often the movement of one step gets more time. */
const ROUNDS: number = 2;

/** The next times, or what is left when there are none. */
interface IStretched {
  /** The staging at its longer times, or `null` when it stays. */
  readonly next: IRetimed | null;

  /**
   * Limits that stay exceeded, because their rounds were used up or a declared second allows
   * no more time. Empty with new times, because the movement is then tested again.
   */
  readonly rounds: readonly IAutoMovieStagingReportRound[];
}

/**
 * Give the movements of one step that exceed a limit of their rig the time that they need.
 *
 * The rounds are counted for each step, so none takes them from another, and only a round that
 * gave new times counts. A bound that contradicts a declared second is left out: the author has
 * stated both the movement and its time, and the report names the limit that this passes. Such a
 * bound is asked for again in a later round, because other times may leave room for it.
 *
 * What lies at the border of two steps belongs to the later one, which knows both sides.
 *
 * @param solve Sets the times for a state.
 */
export function stretchTimes(
  timed: ITimed,
  state: IPassState,
  step: number,
  violations: readonly IAutoMovieResolvedViolation[],
  solve: (state: IPassState) => IAutoMovieStagingResult<ITimed>,
): IStretched {
  const { staging, schedule, steps } = timed;
  const { stretches } = steps[step]!;
  const isOwn = ({ bodies, worst }: IAutoMovieResolvedViolation): boolean =>
    stretches.some(
      ({ body, from, to }) =>
        bodies.includes(body) &&
        schedule.seconds[from]! <= worst &&
        (worst < schedule.seconds[to]! || (worst === schedule.seconds[to]! && to === staging.bodies[body]!.to)),
    );
  const over: readonly IAutoMovieResolvedViolation[] = violations.filter((one) => needsTime(one) && isOwn(one));
  if (over.length === 0) return { next: null, rounds: [] };

  const key: string = `duration/${stretches[0]!.body}/${stretches[0]!.from}`;
  const done: number = state.counts.get(key) ?? 0;
  const asked: readonly IAskedDuration[] = done < ROUNDS ? stretchPhases(timed, over) : [];
  const counts: ReadonlyMap<string, number> = new Map([...state.counts, [key, done + 1]]);
  if (asked.length > 0) {
    const whole: IPassState = { ...state, counts, durations: [...state.durations, ...asked] };
    const all: IAutoMovieStagingResult<ITimed> = solve(whole);
    if (all.success) return { next: { type: "again", timed: all.value, state: whole }, rounds: [] };
  }

  // One that a declared second forbids must not keep the others from their time.
  let next: IRetimed | null = null;
  if (asked.length > 1)
    for (const one of asked) {
      const kept: IPassState = next?.state ?? { ...state, counts };
      const trial: IPassState = { ...kept, durations: [...kept.durations, one] };
      const times: IAutoMovieStagingResult<ITimed> = solve(trial);
      if (times.success) next = { type: "again", timed: times.value, state: trial };
    }
  if (next !== null) return { next, rounds: [] };
  return {
    next,
    rounds: over.map(({ bodies, interval, remains }) => ({
      work: "duration",
      bodies: Array.from(bodies, (body) => staging.bodies[body]!.id),
      interval,
      rounds: done,
      remains,
    })),
  };
}
