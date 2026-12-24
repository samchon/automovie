import type { IAutoMovieResolvedDuration, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentNetwork } from "./IMomentNetwork";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentRing } from "./IMomentRing";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentSolution } from "./IMomentSolution";
import type { MomentAnswer } from "./MomentAnswer";
import { askingRows } from "./askingRows";
import { holdRows } from "./holdRows";
import { isOwnDuration } from "./isOwnDuration";
import { neverMoments } from "./neverMoments";
import { ringFinding } from "./ringFinding";
import { shiftMoments } from "./shiftMoments";
import { solveShares } from "./solveShares";
import { unsettledFinding } from "./unsettledFinding";

/** Share of the tolerance that the slack of all edges on one way adds up to. */
const SLACK_SHARE = 1 / 1024;

/**
 * The seconds of one plan, or what contradicts itself in it.
 *
 * A moment that is counted back from one that an event or a call-off decided may be due
 * before the present second. It cannot be made up for, so its duration asks nothing any
 * more and the moment comes as early as it still may. The first plan has no such second.
 */
export function solvePlan(
  props: AutoMovieKinematicsMomentTimes.IProps,
  plan: IMomentPlan,
): IAutoMovieStagingResult<IMomentSolution> {
  const { moments, durations, tolerance }: AutoMovieKinematicsMomentTimes.IProps = props;
  const never: readonly boolean[] = neverMoments(props, plan);
  const rows: readonly IMomentRow[] = askingRows(props, plan, never);
  const held: readonly IMomentRow[] = holdRows(rows, plan.before, tolerance);
  const late: Set<number> = new Set(plan.late);
  const isBack = ({ duration, tail }: IMomentEdge): boolean => {
    if (duration < 0 || late.has(duration)) return false;
    const bound: IAutoMovieResolvedDuration = durations[duration];
    return tail === bound.to && bound.most < 0 && isOwnDuration(moments, bound);
  };
  for (;;) {
    const network: IMomentNetwork = {
      rows: held.filter(({ duration }: IMomentRow): boolean => !late.has(duration)),
      seconds: plan.seconds,
      never,
      floor: plan.now ?? 0,
      proved: plan.now !== null,
      tolerance,
      slack: (tolerance * SLACK_SHARE) / never.filter((gone: boolean): boolean => !gone).length,
    };
    const answer: MomentAnswer = solveShares(network, moments);
    if (answer.type === "found") {
      const seconds: Float64Array = shiftMoments(network, moments, answer.seconds, answer.giving);
      return {
        success: true,
        value: { seconds: seconds.map((second: number, moment: number): number => never[moment] ? Number.NaN : second), rows, late, wishes: new Map() },
      };
    }
    if (answer.type !== "ring")
      return { success: false, value: null, errors: [unsettledFinding(answer.type, tolerance)] };
    const { edges }: IMomentRing = answer.ring;
    const back: readonly IMomentEdge[] = plan.now !== null && edges.some(({ duration }: IMomentEdge): boolean => duration === -1)
      ? edges.filter(isBack) : [];
    if (back.length === 0)
      return { success: false, value: null, errors: [ringFinding(props, plan, answer.ring, answer.split)] };
    for (const { duration } of back) late.add(duration);
  }
}
