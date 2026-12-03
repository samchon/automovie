import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * The pelvis's descent onto a landing leg, scheduled ahead of the leg's own
 * claim.
 *
 * A swinging leg folds through mid-swing and asks nothing of the pelvis, then
 * straightens toward its heel strike and within a few hundredths of a second
 * asks the pelvis down by centimetres. Following that claim alone would start
 * the descent at the instant the leg runs out, at the leg's full rate. The
 * pelvis instead comes down from its mid-stance height to its double-support
 * one over the second half of single support (Perry and Burnfield): from
 * `START` of the swing it descends on a minimum-jerk profile (Flash and Hogan
 * 1985) to the largest lowering the leg will ask, arriving there at the instant
 * the leg asks it with the rate and the acceleration the leg's claim has there
 * (the engine's `carriedRate` and `carriedAcceleration`, mirrored in time), and
 * follows the leg's claim from then on. A leg near its full reach turns a
 * millimetre of slack into degrees of knee, so the slack the schedule leaves
 * has to close without a step in acceleration, which matching the value and the
 * rate alone would leave. The leg's own claim still holds wherever it exceeds
 * the schedule.
 */

/*
 * A swing's scheduled descent.
 */
export interface IWalkDescentPlan {
  /*
   * The share of the swing at which the schedule meets the leg's claim.
   */
  end: number;

  /*
   * The lowering the leg asks there, metres.
   */
  need: number;

  /*
   * That lowering's rate there, metres per share of the swing.
   */
  rate: number;

  /*
   * That lowering's acceleration there, metres per squared share of the
   * swing.
   */
  bend: number;
}

/*
 * The share of a swing at which its descent begins: mid-swing, where the
 * schedule turns from the stance the foot left to the one it lands in.
 */
export const WALK_DESCENT_START: number = 0.5;

/*
 * The shares of a swing's second half sampled for its largest claim
 * (provisional): the claim is smooth, and the schedule meets it at the
 * sampled share with its rate and acceleration there, whichever share that
 * is.
 */
export const WALK_DESCENT_SAMPLES: number = 16;

/*
 * The share of a swing over which the claim's rate and acceleration are
 * differenced: the second difference's rounding error, the reach solve's
 * nanometre root tolerance over `STEP^2`, stays near 1e-4 m per squared
 * share, far under the claim's own curvature (centimetres over a tenth of the
 * swing, about a metre per squared share), while its truncation error, of
 * order `STEP` times the claim's third derivative, stays as small.
 */
export const WALK_DESCENT_STEP: number = 4e-3;

/*
 * Schedule a swing's descent.
 * Parameter need: The lowering the swinging leg asks at a share of its swing,
 * metres, negative by its slack.
 * Returns: The schedule, meeting the claim at its largest sampled value with
 * the claim's rate and acceleration there, by backward differences.
 */
export function planWalkDescent(need: (u: number) => number): IWalkDescentPlan {
  // The leg folds through mid-swing and asks nothing there, so the search
  // starts a quarter into the second half and runs to the strike.
  let end: number = 1;
  let most: number = need(1);
  for (let k: number = WALK_DESCENT_SAMPLES / 4; k < WALK_DESCENT_SAMPLES; k++) {
    const u: number = WALK_DESCENT_START + ((1 - WALK_DESCENT_START) * k) / WALK_DESCENT_SAMPLES;
    const value: number = need(u);
    if (value > most) {
      most = value;
      end = u;
    }
  }
  const before: number = need(end - WALK_DESCENT_STEP);
  const earlier: number = need(end - 2 * WALK_DESCENT_STEP);
  return {
    end,
    need: most,
    rate: (3 * most - 4 * before + earlier) / (2 * WALK_DESCENT_STEP),
    bend: (most - 2 * before + earlier) / (WALK_DESCENT_STEP * WALK_DESCENT_STEP),
  };
}

/*
 * A swinging leg's claim on the pelvis under its schedule.
 * Parameter schedule: The swing's schedule.
 * Returns: The claim, metres, at a ratio of the swing from `START` on, by the
 * lowering the leg asks at that ratio and the claim the descent starts from,
 * a foot's that asks nothing, both in metres.
 */
export function prepareWalkDescentClaim(
  schedule: IWalkDescentPlan,
): (u: number, actual: number, from: number) => number {
  const span: number = schedule.end - WALK_DESCENT_START;
  const rate: number = schedule.rate * span;
  const bend: number = schedule.bend * span * span;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const carriedRate: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(1);
  const carriedAcceleration: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedAcceleration(1);
  return (u: number, actual: number, from: number): number => {
    if (u >= schedule.end) return actual;
    const x: number = Math.max(0, (u - WALK_DESCENT_START) / span);
    return Math.max(
      actual,
      from +
        (schedule.need - from) * share(x) -
        rate * carriedRate(1 - x) +
        bend * carriedAcceleration(1 - x),
    );
  };
}
