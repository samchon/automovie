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
 * The member of a one-parameter family of postures whose centre of mass
 * lies over a point: a limp body folded over a saddle or a rail comes to
 * rest where its centre is over the ridge, its trunk and legs hanging on
 * either side.
 *
 * Use it when a body hangs on one support and only the static equilibrium
 * decides how it hangs. For a body on its feet, judge the stance with
 * `prepareMeasure` and shift it with `keep`.
 *
 * The family's centre must move monotonically along `axis` as the share
 * grows. The share is found on the centre's signed distance past `over`
 * along `axis` by the Illinois variant of regula falsi (Dowell and Jarratt
 * 1971), one posture solve per step, until the centre lies within 0.1 mm of
 * the point along the axis or a fixed budget of 30 steps is spent; the
 * result depends only on the family, so it is the same on every run. Skill
 * and seed change nothing here.
 *
 * Refusals: `base` (axis `posture`) when the centre lies on one side of the
 * point at both ends of the family, so no member balances there; widen the
 * family or move the point between its ends.
 *
 * Source: static equilibrium of a body on a single support, its centre of
 * mass on the support's vertical.
 *
 * @param context The occurrence's context; its body sets the masses.
 * @param props The family, the point and the axis.
 * @returns The poised share and its posture.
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
  // depends only on the family.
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
