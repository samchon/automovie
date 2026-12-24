import type { IAutoMovieResolvedDuration, IAutoMovieResolvedMoment, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";
import { curveFinding } from "./curveFinding";
import { readCurveWishes } from "./readCurveWishes";
import { relaxCurves } from "./relaxCurves";
import { solvePlan } from "./solvePlan";

/** Part of the tolerance by which a second may still move. */
const REST_SHARE = 1 / 8;

/** Rounds after which wishes that follow a curve count as unsettled. */
const ROUNDS = 50;

/**
 * The seconds of one plan whose wishes may follow curves.
 *
 * Such a wish is the value of its curve at the second at which its duration begins, and that
 * second depends on the wishes before it. First all durations are laid as if nothing pressed
 * them, each curve read where its duration then begins. When the network of the plan gives the
 * same seconds, they are right after one solve. Otherwise the curves are read again at the
 * seconds of the solve, until no second moves by more than a part of the tolerance.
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

  const rest: number = tolerance * REST_SHARE;
  // The wishes depend on these moments alone. What else was laid is no second of a solve yet.
  const read: ReadonlySet<number> = new Set(curves.flatMap(({ from, curve }: ICurveWish): number[] => [from, ...curve.keys.map(({ moment }): number => moment)]));
  let before: Float64Array = relaxCurves(still, plan, curves, rest);
  let seconds: Float64Array = before;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const wishes: ReadonlyMap<number, number> = readCurveWishes(curves, plan, seconds);
    const solved: IAutoMovieStagingResult<IMomentSolution> = solve(still, wishes);
    if (!solved.success) return solved;
    [before, seconds] = [seconds, solved.value.seconds];
    if (seconds.every((second: number, moment: number): boolean =>
      !(Math.abs(second - before[moment]) > rest) || (round === 0 && !read.has(moment))))
      return isMoved ? solve(props, wishes) : solved;
  }
  return { success: false, value: null, errors: [curveFinding(moments, curves, before, seconds)] };
}
