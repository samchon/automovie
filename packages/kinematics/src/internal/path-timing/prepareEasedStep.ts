import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IEasedStep } from "./IEasedStep";
import { easedShare } from "./easedShare";
import { easedStep } from "./easedStep";
import { readEasedStep } from "./readEasedStep";

/**
 * Prepare an eased step shaper for one peak so repeated target queries reuse the
 * bends, jerks and peak speed.
 *
 * Rejects an out-of-range product before computing the step.
 */
export function prepareEasedStep(
  peak: number,
): (
  meets: AutoMovieKinematicsEasedStep.IProps["meets"],
) => IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  let step: IEasedStep | null = null;
  let greatest: number | null = null;
  return (meets): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> => {
    if (meets.type === "product" && (meets.product < 0 || meets.product >= 3))
      return {
        success: false,
        value: null,
        errors: [
          stagedFinding("AutoMovieKinematicsEasedStep.shape", {
            kind: "missed",
            value: meets.product,
            expected: "A speed at the target that one forward movement can have there",
            reason:
              meets.product < 0
                ? `The speed at the target goes back. Times the time and over the way it is ${meets.product}, and a movement that only goes forward has 0 at least.`
                : `The speed at the target times the time, over the way, is ${meets.product}. A movement that begins at rest and only goes forward stays below 3.`,
            fix: "State a turning point before the target, a shorter time or a lower speed.",
          }),
        ],
      };
    if (step === null) step = easedStep(peak);
    const share: number = meets.type === "share"
      ? meets.share
      : easedShare(step, meets.product);
    const [done, speed]: readonly [number, number, number] = readEasedStep(step, share);
    if (greatest === null)
      greatest = share === peak ? speed : readEasedStep(step, peak)[1];
    const product: number = share <= step.bends[0] ? 3 : (share * speed) / done;
    return {
      success: true,
      value: {
        ...step,
        greatest,
        share,
        done,
        product,
      },
    };
  };
}
