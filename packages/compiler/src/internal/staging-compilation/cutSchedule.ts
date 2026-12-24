import type { IAutoMovieResolvedSchedule, IAutoMovieResolvedStaging, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsMomentTimes } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import { muteStatement } from "./muteStatement";
import { placeFinding } from "./placeFinding";

/** A staging whose time is divided. */
interface ICut {
  /** The staging, without the statements that stand against others at these seconds. */
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;
}

/**
 * Divide the time of a staging into phases.
 *
 * Statements can exclude each other only now, for example when two holders leave a gap or when
 * one speaks of a body that is not there. Then each is taken in the order of the text as long
 * as the ones before it allow it, and every other one is left out and told.
 */
export function cutSchedule(
  passes: Pick<IPasses, "cutPhases" | "tell">,
  staging: IAutoMovieResolvedStaging,
  { seconds, missed }: Pick<AutoMovieKinematicsMomentTimes.ITimes, "seconds" | "missed">,
): IAutoMovieStagingResult<ICut> {
  const cut = (one: IAutoMovieResolvedStaging): IAutoMovieStagingResult<ICut> => {
    const schedule: ReturnType<IPasses["cutPhases"]> = passes.cutPhases({ staging: one, seconds, missed });
    return schedule.success ? { success: true, value: { staging: one, schedule: schedule.value } } : { ...schedule, value: null };
  };
  const whole: IAutoMovieStagingResult<ICut> = cut(staging);
  if (whole.success) return whole;
  const none: IAutoMovieStagingResult<ICut> = cut({
    ...staging,
    statements: staging.statements.map((one) => (one.statement.type === "instant" ? one : muteStatement(one))),
  });
  if (!none.success) return whole;
  let found: ICut = none.value;
  for (const [number, resolved] of staging.statements.entries()) {
    if (resolved.statement.type === "instant") continue;
    const { statements } = found.staging;
    const more: IAutoMovieStagingResult<ICut> = cut({ ...staging, statements: statements.map((one, at) => (at === number ? resolved : one)) });
    if (more.success) found = more.value;
    else more.errors.forEach((error) => passes.tell(placeFinding(staging, number, error)));
  }
  return { success: true, value: found };
}
