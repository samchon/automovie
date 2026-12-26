import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";
import { answerTimes } from "./answerTimes";
import { beginPlan } from "./beginPlan";
import { callOff } from "./callOff";
import { endsAny } from "./endsAny";
import { hasPassed } from "./hasPassed";
import { nextCut } from "./nextCut";
import { passEvent } from "./passEvent";
import { prepareGround } from "./prepareGround";
import { solveCurves } from "./solveCurves";

/**
 * Seconds for all moments, from one plan to the next.
 *
 * The first plan is made as if no event came and nothing were called off. Then what
 * changes it is taken in the order of its seconds: an event before a moment that calls
 * something off at the same second, and of two alike the one with the smaller number.
 * Each change keeps all seconds before it and plans the rest again, and each is taken
 * once, so the plans end.
 *
 * What the last plan had to leave out is told with its seconds. The plan before the first call
 * that ends something in force stands beside it.
 */
export function solveMoments(
  props: AutoMovieKinematicsMomentTimes.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes, AutoMovieKinematicsMomentTimes.ITimes> {
  const events: { readonly moment: number; readonly second: number }[] = props.events
    .flatMap(({ moment, second }) => second === null || hasPassed(props.past, moment) ? [] : [{ moment, second }])
    .sort((a, b): number => a.second === b.second ? a.moment - b.moment : a.second - b.second);
  const ground: IMomentGround = prepareGround(props);
  let plan: IMomentPlan = beginPlan(props, ground);
  let come: number = 0;
  let before: AutoMovieKinematicsMomentTimes.IBefore | null = null;
  for (;;) {
    const solution: IMomentSolution = solveCurves(props, ground, plan);
    const cut: number | null = nextCut(plan.cuts, solution.seconds);
    if (
      come < events.length &&
      (cut === null ||
      events[come].second <= solution.seconds[cut] + props.tolerance)
    ) {
      const { moment, second } = events[come++];
      plan = passEvent(plan, solution, moment, second);
    } else if (cut !== null) {
      if (
        before === null &&
        endsAny(plan.cuts, solution.seconds, cut, props.tolerance)
      )
        before = { ...answerTimes(props, plan, solution), moment: cut };
      plan = callOff(props, ground, plan, solution, cut);
    } else {
      const errors: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [
        ...solution.given.map(({ finding }) => finding),
        ...solution.told,
      ];
      const value: AutoMovieKinematicsMomentTimes.ITimes = {
        ...answerTimes(props, plan, solution),
        before,
      };
      return errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors };
    }
  }
}
