import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPassState } from "../leg-solving/IPassState";
import type { IRetiming } from "../leg-solving/IRetiming";
import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedDuration } from "./IAskedDuration";
import type { IClockViolation } from "./IClockViolation";
import { isSameSeconds } from "./isSameSeconds";
import { markFound } from "./markFound";
import { needsTime } from "./needsTime";
import { stretchPhases } from "./stretchPhases";

/**
 * Give the movements of one step that exceed a limit of their rig the time that they need. What only the
 * join between two poses exceeds needs none.
 *
 * Only bounds proven monotonic in duration may enter `state.durations`: direct monotone duration
 * bounds and phase-scaled bounds on spans without gravity-driven ballistic flights or fixed
 * nonzero endpoint rates. A fixed nonzero rate can be feasible at a shorter duration and infeasible
 * at a longer one, so non-monotonic phase scaling is withheld instead of storing a false lower bound.
 *
 * The rounds are counted for each step, so none takes them from another, and only a round that
 * gave new times counts. A bound that contradicts a declared second gives way: the author has
 * stated both the movement and its time, and the report names the limit that this passes. It stays
 * asked for, because other times may leave room for it.
 *
 * What would gain less time than the tolerance asks for none.
 *
 * What lies at the border of two steps belongs to the later one, which knows both sides.
 *
 * @param solve Sets the times for a state, or `null` when the seconds stay as they are.
 * @param when Whether it is asked before anything of the step is corrected or behind it. Each has its own round,
 *   because a correction may lead the joints through poses that need another time.
 */
export function stretchTimes(
  timed: ITimed,
  state: IPassState,
  step: number,
  violations: readonly IClockViolation[],
  solve: ((state: IPassState) => IAutoMovieStagingResult<ITimed>) | null,
  when: "before" | "behind" = "behind",
): IRetiming {
  if (solve === null) return { next: null, rounds: [] };
  const { staging, schedule, steps } = timed;
  const { stretches } = steps[step]!;
  const isOwn = ({ bodies, worst }: IClockViolation): boolean =>
    stretches.some(
      ({ body, from, to }) =>
        bodies.includes(body) &&
        schedule.seconds[from]! <= worst &&
        (worst < schedule.seconds[to]! || (worst === schedule.seconds[to]! && to === staging.bodies[body]!.to)),
    );
  const over: readonly IClockViolation[] = violations.filter(
    (one) => needsTime(one) && isOwn(one),
  );
  const { time: tolerance } = staging.staging.tolerance;
  const asked: readonly IAskedDuration[] = over.length === 0
    ? []
    : stretchPhases(timed, over, tolerance);
  if (asked.length === 0) return { next: null, rounds: [] };

  const key: string = `duration/${when}/${stretches[0]!.body}/${stretches[0]!.from}`;
  const done: number = state.counts.get(key) ?? 0;
  if (done < ROUNDS) {
    const next: IPassState = {
      ...state,
      counts: new Map([...state.counts, [key, done + 1]]),
      durations: [...state.durations, ...markFound(state, asked)],
    };
    const times: IAutoMovieStagingResult<ITimed> = solve(next);
    if (
      times.success &&
      !isSameSeconds(schedule.seconds, times.value.schedule.seconds, tolerance)
    )
      return { next: { type: "again", timed: times.value, state: next }, rounds: [] };
  }
  return {
    next: null,
    rounds: over.map(({ bodies, interval, remains }) => ({
      work: "duration",
      bodies: Array.from(bodies, (body) => staging.bodies[body]!.id),
      interval,
      rounds: done,
      remains,
    })),
  };
}

/**
 * How often the movement of one step gets more time on each side of its corrections. ASSUMED: a way through the same poses scales with its
 * time, so one bound meets the limit, and what still exceeds it is told.
 */
const ROUNDS: number = 1;
