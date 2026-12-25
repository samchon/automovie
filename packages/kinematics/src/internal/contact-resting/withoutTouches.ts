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
  return {
    ...state,
    durations: state.durations.filter(isDeclared),
    limits: new Map(
      [...state.limits].flatMap(([step, asked]) =>
        Number(step.split("/")[1]) < moments.length
          ? [[step, asked.filter(isDeclared)] as const]
          : [],
      ),
    ),
  };
}
