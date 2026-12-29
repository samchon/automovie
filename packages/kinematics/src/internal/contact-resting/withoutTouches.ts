import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IPassState } from "../leg-solving/IPassState";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";

/**
 * What the rounds have found, without what speaks of the statements and the moments that touches
 * have added.
 *
 * Other touches give these numbers another meaning. What is missing then is found again. The rounds
 * stay counted, so changing touches never give them more.
 *
 * @param staging The reading without touches.
 */
export function withoutTouches(
  state: IPassState,
  { moments, statements }: Pick<IAutoMovieResolvedStaging, "moments" | "statements">,
): IPassState {
  const isDeclared = (
    { bound: { from, to }, statement }: IAskedDuration,
  ): boolean =>
    from < moments.length &&
      to < moments.length &&
      statement < statements.length;
  let limits: Map<string, readonly IAskedDuration[]> | undefined;
  for (const [step, asked] of state.limits) {
    const first = step.indexOf("/");
    const last = step.indexOf("/", first + 1);
    const at = first < 0 ? NaN : Number(step.slice(first + 1, last < 0 ? undefined : last));
    if (!(at < moments.length)) (limits ??= new Map(state.limits)).delete(step);
    else if (!asked.every(isDeclared)) (limits ??= new Map(state.limits)).set(step, asked.filter(isDeclared));
  }
  const durations = state.durations.every(isDeclared) ? state.durations : state.durations.filter(isDeclared);
  return !limits && durations === state.durations ? state : { ...state, durations, limits: limits ?? state.limits };
}
