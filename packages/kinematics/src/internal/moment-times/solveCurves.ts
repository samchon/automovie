import type { IAutoMovieResolvedDuration, IAutoMovieResolvedMoment, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";
import { readCurveWishes } from "./readCurveWishes";
import { solvePlan } from "./solvePlan";
import { unsettledFinding } from "./unsettledFinding";

/** Part of the tolerance by which all wishes together may still change. */
const REST_SHARE = 1 / 8;

/** Rounds after which wishes that follow a curve count as unsettled. */
const ROUNDS = 50;

/**
 * The seconds of one plan whose wishes may follow curves.
 *
 * Such a wish is the value of its curve at the second at which its duration begins, and that
 * second depends on the wishes before it. So the plan is solved with the wishes that were
 * read last, and they are read again at its seconds, until all of them together change by
 * less than a part of the tolerance. A wish whose duration began before the present second
 * stays as it was read then.
 *
 * Shifts of single moments take no part in this, because they are measured from the seconds
 * that hold without them.
 */
export function solveCurves(
  props: AutoMovieKinematicsMomentTimes.IProps,
  plan: IMomentPlan,
): IAutoMovieStagingResult<IMomentSolution> {
  const { moments, durations, wanted, tolerance }: AutoMovieKinematicsMomentTimes.IProps = props;
  const curves: readonly ICurveWish[] = durations.flatMap(({ prefers, ...duration }: IAutoMovieResolvedDuration, index: number): readonly ICurveWish[] =>
    prefers === null || typeof prefers === "number" || prefers.type !== "curve" ? [] : [{ ...duration, index, curve: prefers }]);
  if (curves.length === 0) return solvePlan(props, plan);

  const isMoved: boolean = moments.some(({ shift }: IAutoMovieResolvedMoment): boolean => shift !== 0);
  const still: AutoMovieKinematicsMomentTimes.IProps = isMoved
    ? { ...props, moments: moments.map((moment: IAutoMovieResolvedMoment): IAutoMovieResolvedMoment => ({ ...moment, shift: 0 })) }
    : props;
  const solve = (asked: AutoMovieKinematicsMomentTimes.IProps, wishes: ReadonlyMap<number, number>): IAutoMovieStagingResult<IMomentSolution> => {
    const solved: IAutoMovieStagingResult<IMomentSolution> = solvePlan(
      { ...asked, wanted: [...wanted, ...Array.from(wishes, ([duration, seconds]): AutoMovieKinematicsMomentTimes.IWanted => ({ duration, seconds }))] },
      plan,
    );
    return solved.success ? { ...solved, value: { ...solved.value, wishes } } : solved;
  };

  // The first seconds only have to order the passes and place the keys.
  let wishes: ReadonlyMap<number, number> = new Map(curves.map(({ index, curve }: ICurveWish): [number, number] => [index, curve.keys[0]!.value]));
  let solved: IAutoMovieStagingResult<IMomentSolution> = solve(still, wishes);
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (!solved.success) return solved;
    const next: ReadonlyMap<number, number> = readCurveWishes(curves, plan, solved.value.seconds, round === 0);
    const change: number = curves.reduce((sum: number, { index }: ICurveWish): number => {
      const [before, after]: readonly (number | undefined)[] = [wishes.get(index), next.get(index)];
      return before === after ? sum : before === undefined || after === undefined ? Infinity : sum + Math.abs(after - before);
    }, 0);
    if (change <= tolerance * REST_SHARE) return isMoved ? solve(props, wishes) : solved;
    wishes = next;
    solved = solve(still, wishes);
  }
  return solved.success ? { success: false, value: null, errors: [unsettledFinding("curve", tolerance)] } : solved;
}
