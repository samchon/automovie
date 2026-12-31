import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { stagedFinding } from "../staged-motion/stagedFinding";

/** Refuse an out-of-range target product before constructing the peak profile. */
export function refuseProduct(
  product: number,
): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  return {
    success: false,
    value: null,
    errors: [
      stagedFinding("AutoMovieKinematicsEasedStep.shape", {
        kind: "missed",
        value: product,
        expected: "A speed at the target that one forward movement can have there",
        reason:
          product < 0
            ? `The speed at the target goes back. Times the time and over the way it is ${product}, and a movement that only goes forward has 0 at least.`
            : `The speed at the target times the time, over the way, is ${product}. A movement that begins at rest and only goes forward stays below 3.`,
        fix: "State a turning point before the target, a shorter time or a lower speed.",
      }),
    ],
  };
}
