import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IEasedStep } from "./IEasedStep";
import { easedThirds } from "./easedThirds";

/**
 * The step with the least squared change of acceleration for a peak.
 *
 * Among steps of three pieces with a constant third derivative each, one number is
 * free, the first bend. The integral of the squared third derivative has one low
 * over it. Any other bend would still give a step that rests at both ends and is
 * fastest at the peak, so the width of the search moves the shape alone.
 *
 * A late peak is the mirror of the early one and is built as such. So the two never
 * differ by a rounding of the search.
 *
 * @param peak Share at which it is fastest, above 0 and below 1.
 *
 * @reference [T. Flash and N. Hogan, The Coordination of Arm Movements: An Experimentally Confirmed Mathematical Model, J. Neurosci. 5(7):1688–1703 (1985)](https://doi.org/10.1523/JNEUROSCI.05-07-01688.1985): minimum squared-jerk rest-to-rest trajectory shaping.
 * @reference [R. P. Brent, Algorithms for Minimization without Derivatives (Prentice-Hall, 1973), Ch. 5](https://maths-people.anu.edu.au/~brent/pub/pub011.html): 1D bracketed minimization of the unimodal squared-jerk integral.
 */
export function easedStep(peak: number): IEasedStep {
  const early: number = Math.min(peak, 1 - peak);
  // For a centred peak the squared jerk integrates to 72 / (b (1-b)^2 (1-2b)).
  // Its minimum on (0, 1/2) is the smaller root of 8b² - 7b + 1.
  if (early === 0.5) return easedThirds(early, (7 - Math.sqrt(17)) / 16);
  const { at } = AutoMovieGeometryMath.bracketedMinimum(
    (bend: number): number => {
      const { bends, thirds } = easedThirds(early, bend);
      return (thirds[0] * thirds[0]) * bends[0] + (thirds[1] * thirds[1]) * (bends[1] - bends[0]) + (thirds[2] * thirds[2]) * (1 - bends[1]);
    },
    0,
    early,
    BEND_TOLERANCE,
  );
  const step: IEasedStep = easedThirds(early, at);
  if (peak === early) return step;
  return {
    bends: [1 - step.bends[1], 1 - step.bends[0]],
    thirds: [step.thirds[2], step.thirds[1], step.thirds[0]],
  };
}

/** Width to which the first bend is located, a share of the time. */
const BEND_TOLERANCE = 1e-4;
