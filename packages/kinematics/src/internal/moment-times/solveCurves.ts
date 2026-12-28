import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentAsking } from "./IMomentAsking";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";
import type { SettledSeconds } from "./SettledSeconds";
import { curveFinding } from "./curveFinding";
import { prepareAsking } from "./prepareAsking";
import { readCurveWishes } from "./readCurveWishes";
import { relaxCurves } from "./relaxCurves";
import { settleSeconds } from "./settleSeconds";
import { solvePlan } from "./solvePlan";

/** Part of the tolerance by which a second may miss what its curves want without another solve. */
const REST_SHARE = 1 / 8;

/**
 * The seconds of one plan whose wishes may follow curves.
 *
 * Such a wish is the value of its curve at the second at which its duration begins, and that
 * second depends on the wishes before it. First all durations are laid as if nothing pressed
 * them, each curve read where its duration then begins. When the network of the plan gives the
 * same seconds, they are right after one solve. Otherwise the curves are read again at what it
 * gives. Repeat the secant correction only while the greatest miss decreases.
 *
 * Shifts of single moments take no part in this, because they are measured from the seconds
 * that hold without them.
 *
 * What the best solve still misses is told.
 *
 * @param ground What the staging says, by `prepareGround`.
 */
export function solveCurves(
  props: AutoMovieKinematicsMomentTimes.IProps,
  ground: IMomentGround,
  plan: IMomentPlan,
  prepared?: {
    readonly asking: IMomentAsking;
    readonly curves: readonly ICurveWish[];
  },
): IMomentSolution {
  const { moments, durations, wanted, tolerance }: AutoMovieKinematicsMomentTimes.IProps = props;
  const curves: readonly ICurveWish[] = prepared?.curves ?? durations.flatMap(
    (
      { prefers, ...duration }: IAutoMovieResolvedDuration,
      index: number,
    ): readonly ICurveWish[] =>
      prefers === null || typeof prefers === "number" || prefers.type !== "curve"
        ? []
        : [{ ...duration, index, curve: prefers }],
  );
  // Every solve below asks for the same things, and only the wishes differ.
  const asking: IMomentAsking = prepared?.asking ?? prepareAsking(props, ground, plan);
  if (curves.length === 0) return solvePlan(props, ground, plan, asking);

  const isMoved: boolean = moments.some(
    ({ shift }: IAutoMovieResolvedMoment): boolean => shift !== 0,
  );
  const still: AutoMovieKinematicsMomentTimes.IProps = isMoved
    ? {
        ...props,
        moments: moments.map(
          (moment: IAutoMovieResolvedMoment): IAutoMovieResolvedMoment => ({
            ...moment,
            shift: 0,
          }),
        ),
      }
    : props;
  const solve = (
    asked: AutoMovieKinematicsMomentTimes.IProps,
    wishes: ReadonlyMap<number, number>,
  ): IMomentSolution => ({
    ...solvePlan(
      { ...asked, wanted: [...wanted, ...Array.from(wishes, (
        [duration, seconds],
      ): AutoMovieKinematicsMomentTimes.IWanted => ({ duration, seconds }))] },
      ground,
      plan,
      asking,
    ),
    wishes,
  });

  const laid: Float64Array = relaxCurves(still, ground, plan, asking, curves);
  // The wishes depend on these moments alone. One that is known or does not come is no unknown.
  const read: readonly number[] = [...new Set(curves.flatMap((
    { from, curve }: ICurveWish,
  ): number[] => [from, ...curve.keys.map((
    { moment },
  ): number => moment)]))]
    .filter((moment: number): boolean => plan.seconds[moment] === null && laid[moment] < Infinity);
  const correct = (at: Float64Array): SettledSeconds<ICurveRound> => settleSeconds(
    at,
    read,
    tolerance * REST_SHARE,
    tolerance,
    (seconds: Float64Array) => {
      const wishes: ReadonlyMap<number, number> = readCurveWishes(
        curves,
        plan,
        seconds,
      );
      const solved: IMomentSolution = solve(still, wishes);
      return { seconds: solved.seconds, answer: { wishes, solved } };
    },
  );
  let found: SettledSeconds<ICurveRound> = correct(laid);
  if (found.type === "open") {
    // At least halving the remaining miss per secant round closes initialMiss to tolerance in ceil(log2(initialMiss / tolerance)) rounds.
    const initialMiss: number = Math.abs(found.miss);
    let maxRounds: number = 1;
    for (
      let span: number = tolerance;
      span < initialMiss && span * 2 > span;
      span *= 2
    )
      ++maxRounds;
    for (let round: number = 1; found.type === "open" && round < maxRounds; ++round) {
      const next: SettledSeconds<ICurveRound> = correct(
        found.answer.solved.seconds,
      );
      if (next.type === "open" && Math.abs(next.miss) >= Math.abs(found.miss))
        break;
      found = next;
    }
  }
  const { wishes, solved }: ICurveRound = found.answer;
  const solution: IMomentSolution = isMoved ? solve(props, wishes) : solved;
  return found.type === "open"
    ? {
        ...solution,
        told: [...solution.told, curveFinding(moments, curves, found)],
      }
    : solution;
}

/** One solve of the network with the wishes that were read for it. */
interface ICurveRound {
  readonly wishes: ReadonlyMap<number, number>;
  readonly solved: IMomentSolution;
}
