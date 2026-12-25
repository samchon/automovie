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
 */
export function easedStep(peak: number): IEasedStep {
  const early: number = Math.min(peak, 1 - peak);
  // For a centred peak the squared jerk integrates to 72 / (b (1-b)^2 (1-2b)).
  // Its minimum on (0, 1/2) is the smaller root of 8b² - 7b + 1.
  if (early === 0.5) return easedThirds(early, (7 - Math.sqrt(17)) / 16);
  const { at } = AutoMovieGeometryMath.bracketedMinimum(
    (bend: number): number => {
      const { bends, thirds } = easedThirds(early, bend);
      return thirds[0] ** 2 * bends[0] + thirds[1] ** 2 * (bends[1] - bends[0]) + thirds[2] ** 2 * (1 - bends[1]);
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
