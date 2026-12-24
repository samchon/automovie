import type {
  IAutoMovieResolvedViolation,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IAskedDuration } from "./IAskedDuration";
import type { IPassState } from "./IPassState";
import type { ITimed } from "./ITimed";
import { needsTime } from "./needsTime";
import { stretchPhases } from "./stretchPhases";

/** How often the movement of one body gets more time. */
const ROUNDS: number = 2;

/** The next times, or what is left when there are none. */
interface IStretched {
  /** The staging at its longer times with what led to them, or `null` when it stays. */
  readonly next: { readonly timed: ITimed; readonly state: IPassState } | null;

  /** Limits that are still exceeded although their rounds were used up. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];
}

/**
 * Give movements that exceed a limit of their rig the time that they need.
 *
 * The rounds are counted for each body, so none takes them from another. A bound that
 * contradicts a declared second is left out: the author has stated both the movement and
 * its time, and the report names the limit that this passes.
 *
 * @param solve Sets the times for a state.
 */
export function stretchTimes(
  timed: ITimed,
  state: IPassState,
  violations: readonly IAutoMovieResolvedViolation[],
  solve: (state: IPassState) => IAutoMovieStagingResult<ITimed>,
): IStretched {
  const over: readonly IAutoMovieResolvedViolation[] = violations.filter(needsTime);
  const countOf = (body: number): number => state.counts.get(`duration/${body}`) ?? 0;
  const isUsedUp = ({ bodies }: IAutoMovieResolvedViolation): boolean => bodies.some((body) => countOf(body) >= ROUNDS);
  const open: readonly IAutoMovieResolvedViolation[] = over.filter((one) => !isUsedUp(one));
  const asked: readonly IAskedDuration[] = stretchPhases(timed, open).filter(
    ({ bound }) => !state.refused.has(`${bound.from}:${bound.to}`),
  );
  const rounds: readonly IAutoMovieStagingReportRound[] = over
    .filter(isUsedUp)
    .map(({ bodies, interval, remains }) => ({
      work: "duration",
      bodies: Array.from(bodies, (body) => timed.staging.bodies[body]!.id),
      interval,
      rounds: ROUNDS,
      remains,
    }));
  if (asked.length === 0) return { next: null, rounds };

  const counts: Map<string, number> = new Map(state.counts);
  for (const body of new Set(open.flatMap(({ bodies }) => [...bodies]))) counts.set(`duration/${body}`, countOf(body) + 1);
  const whole: IPassState = { ...state, counts, durations: [...state.durations, ...asked] };
  const all: IAutoMovieStagingResult<ITimed> = solve(whole);
  if (all.success) return { next: { timed: all.value, state: whole }, rounds };

  // One that a declared second forbids must not keep the others from their time.
  let next: { readonly timed: ITimed; readonly state: IPassState } | null = null;
  let kept: IPassState = { ...state, counts };
  for (const one of asked) {
    const trial: IPassState = { ...kept, durations: [...kept.durations, one] };
    const times: IAutoMovieStagingResult<ITimed> = solve(trial);
    if (times.success) {
      kept = trial;
      next = { timed: times.value, state: trial };
    } else kept = { ...kept, refused: new Set([...kept.refused, `${one.bound.from}:${one.bound.to}`]) };
  }
  return { next: next === null ? null : { ...next, state: kept }, rounds };
}
