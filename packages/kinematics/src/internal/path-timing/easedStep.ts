import type { IEasedStep } from "./IEasedStep";
import { easedThirds } from "./easedThirds";

/**
 * The step with the least squared change of acceleration for a peak.
 *
 * Among steps of three pieces with a constant third derivative each, one number is
 * free, the first bend. With `d = 1 - 2p` and `a = (t - d) / (1 + t)`, the integrated
 * squared third derivative is stationary at the unique root of
 * `F(t) = t²(-1 + 5t - 2t²) - d²(1 + 5t - 4t²) = 0` on `(max(d, 1/5), 1)`, where
 * `F` is strictly convex.
 *
 * A late peak is the mirror of the early one and is built as such. So the two never
 * differ by a rounding of the search.
 *
 * @param peak Share at which it is fastest, above 0 and below 1.
 *
 * @reference [T. Flash and N. Hogan, The Coordination of Arm Movements: An Experimentally Confirmed Mathematical Model, J. Neurosci. 5(7):1688–1703 (1985)](https://doi.org/10.1523/JNEUROSCI.05-07-01688.1985): minimum squared-jerk rest-to-rest trajectory shaping.
 */
export function easedStep(
  peak: number,
  tolerance: number = STEP_TOLERANCE,
): IEasedStep {
  const early: number = Math.min(peak, 1 - peak);
  // For a centred peak the squared jerk integrates to 72 / (b (1-b)^2 (1-2b)).
  // Its minimum on (0, 1/2) is the smaller root of 8b² - 7b + 1.
  if (early === 0.5) return HALF_EASED_STEP;
  const d: number = 1 - 2 * early;
  const d2: number = d * d;
  const stop: number = tolerance > 0 ? tolerance : STEP_TOLERANCE;
  let low: number = Math.max(d, 0.2);
  let high: number = d <= 1 / 3 ? 0.6 : 1;
  const seed: number =
    d <= 1 / 3
      ? 0.21922359359558488 + d2 * (3.736 - 9.57 * d2)
      : (3 + 5 * d2) / (5 + 3 * d2);
  let t: number = seed > low && seed < high ? seed : high;
  for (let iteration: number = 0; iteration < MAX_ITERATIONS; ++iteration) {
    const t2: number = t * t;
    const value: number = t2 * (-1 + t * (5 - 2 * t)) - d2 * (1 + t * (5 - 4 * t));
    if (value === 0) break;
    if (value > 0) high = t;
    else low = t;
    if (high - low <= stop * high) break;
    const slope: number = t * (-2 + t * (15 - 8 * t)) + d2 * (8 * t - 5);
    const delta: number = value / slope;
    const next: number = t - delta;
    if (Math.abs(delta) <= stop * t) {
      if (next > low && next < high) t = next;
      break;
    }
    if (next > low && next < high) t = next;
    else {
      const middle: number = (low + high) / 2;
      if (middle === low || middle === high) break;
      t = middle;
    }
  }
  const step: IEasedStep = easedThirds(early, (t - d) / (1 + t));
  if (peak === early) return step;
  return {
    bends: [1 - step.bends[1], 1 - step.bends[0]],
    thirds: [step.thirds[2], step.thirds[1], step.thirds[0]],
  };
}

/** Default relative convergence tolerance for the stationary-point Newton search. */
const STEP_TOLERANCE: number = 1e-14;

/** Iteration cap for the safeguarded convex Newton solve. */
const MAX_ITERATIONS: number = 16;

/** Pure mathematical constant for the centred eased step (`peak = 0.5`). */
export const HALF_EASED_STEP: IEasedStep = Object.freeze(
  easedThirds(0.5, (7 - Math.sqrt(17)) / 16),
);
