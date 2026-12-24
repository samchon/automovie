import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";
import { answerTimes } from "./answerTimes";
import { beginPlan } from "./beginPlan";
import { callOff } from "./callOff";
import { nextCut } from "./nextCut";
import { openForms } from "./openForms";
import { passEvent } from "./passEvent";
import { solvePlan } from "./solvePlan";

/**
 * Seconds for all moments, from one plan to the next.
 *
 * The first plan is made as if no event came and nothing were called off. Then what
 * changes it is taken in the order of its seconds: an event before a moment that calls
 * something off at the same second, and of two alike the one with the smaller number.
 * Each change keeps all seconds before it and plans the rest again, and each is taken
 * once, so the plans end.
 */
export function solveMoments(
  props: AutoMovieKinematicsMomentTimes.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> {
  const unsolved: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = openForms(props);
  if (unsolved.length > 0) return { success: false, value: null, errors: unsolved };

  const events: { readonly moment: number; readonly second: number }[] = props.events
    .flatMap(({ moment, second }) => second === null ? [] : [{ moment, second }])
    .sort((a, b): number => a.second === b.second ? a.moment - b.moment : a.second - b.second);
  let plan: IMomentPlan = beginPlan(props);
  let come: number = 0;
  for (;;) {
    const solved: IAutoMovieStagingResult<IMomentSolution> = solvePlan(props, plan);
    if (!solved.success) return solved;
    const solution: IMomentSolution = solved.value;
    const cut: number | null = nextCut(plan.cuts, solution.seconds);
    if (come < events.length && (cut === null || events[come].second <= solution.seconds[cut] + props.tolerance)) {
      const { moment, second } = events[come++];
      plan = passEvent(plan, solution, moment, second);
    } else if (cut !== null) plan = callOff(props, plan, solution, cut);
    else return { success: true, value: answerTimes(props, plan, solution) };
  }
}
