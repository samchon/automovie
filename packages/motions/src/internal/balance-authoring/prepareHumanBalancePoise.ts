import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanBalancePoiseSample } from "./IHumanBalancePoiseSample";
import { prepareHumanBalancePoiseSample } from "./prepareHumanBalancePoiseSample";
import { HUMAN_BALANCE_POISE_BUDGET } from "./HUMAN_BALANCE_POISE_BUDGET";
import { HUMAN_BALANCE_POISE_TOLERANCE } from "./HUMAN_BALANCE_POISE_TOLERANCE";

/**
 * Find the posture whose centre of mass lies over a support point.
 *
 * The family's centre must move monotonically along the search axis.
 * Uses Illinois regula falsi (Dowell and Jarratt 1971).
 *
 * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
 */
export function prepareHumanBalancePoise(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBalance.IPoise,
): IAutoMovieMotionHumanBalance.IPoised {
  const sample: (ratio: number) => IHumanBalancePoiseSample = prepareHumanBalancePoiseSample(
    context,
    props,
  );
  let low: number = 0;
  let high: number = 1;
  const first: IHumanBalancePoiseSample = sample(low);
  if (first.distance === 0) return { share: first.share, posture: first.posture };
  const last: IHumanBalancePoiseSample = sample(high);
  if (last.distance === 0) return { share: last.share, posture: last.posture };
  if (first.distance > 0 === last.distance > 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "posture",
      value: null,
      reason: `the centre of mass lies ${first.distance > 0 ? "past" : "short of"} the point at both ends of the family`,
      fix: "widen the family or move the point between its ends",
    });
  // The Illinois variant of regula falsi (Dowell and Jarratt 1971): the
  // centre moves smoothly along the family, so it converges superlinearly
  // where bisection needs a solve per halved bracket. It stops at a tenth
  // of a millimetre along the axis, or after a fixed budget, so the result
  // depends only on the family. The stop is on the residual in metres, which
  // `AutoMovieEngineMath.bracketedRoot` and `bracketedCrossing` cannot state:
  // they stop on the bracket's width in the share. `AutoMovieEngineIllinois`
  // stops on the residual but forgets the kept end on a sign change, so it
  // halves a step later than Dowell and Jarratt's rule this loop follows.
  let fLow: number = first.distance;
  let fHigh: number = last.distance;
  let side: number = 0;
  let trial: IHumanBalancePoiseSample = first;
  for (let i: number = 0; i < HUMAN_BALANCE_POISE_BUDGET; ++i) {
    trial = sample((low * fHigh - high * fLow) / (fHigh - fLow));
    const { distance: value, share } = trial;
    if (Math.abs(value) <= HUMAN_BALANCE_POISE_TOLERANCE) break;
    if (value > 0 === fHigh > 0) {
      high = share;
      fHigh = value;
      if (side === 1) fLow /= 2;
      side = 1;
    } else {
      low = share;
      fLow = value;
      if (side === -1) fHigh /= 2;
      side = -1;
    }
  }
  return { share: trial.share, posture: trial.posture };
}
