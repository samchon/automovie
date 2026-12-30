import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IEasedStep } from "./IEasedStep";
import { easedShare } from "./easedShare";
import { easedStep } from "./easedStep";
import { readEasedStep } from "./readEasedStep";

/** Shape a step and find where its target is met, or refuse a product that no share has. */
export function shapeEasedStep({
  peak,
  meets,
}: AutoMovieKinematicsEasedStep.IProps): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  if (meets.type === "product" && (meets.product < 0 || meets.product >= 3))
    return refuseProduct(meets.product);
  const step: IEasedStep = easedStep(peak);
  return answerEasedStep(step, peak, null, meets).result;
}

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

/** Evaluate one target share or product against an already prepared peak step. */
export function answerEasedStep(
  step: IEasedStep,
  peak: number,
  knownGreatest: number | null,
  meets: AutoMovieKinematicsEasedStep.IProps["meets"],
): {
  readonly greatest: number;
  readonly result: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep>;
} {
  const share: number = meets.type === "share"
    ? meets.share
    : easedShare(step, meets.product);
  const [done, speed]: readonly [number, number, number] = readEasedStep(step, share);
  const greatest: number = knownGreatest ??
    (share === peak ? speed : readEasedStep(step, peak)[1]);
  const product: number = share <= step.bends[0] ? 3 : (share * speed) / done;
  return {
    greatest,
    result: {
      success: true,
      value: {
        ...step,
        greatest,
        share,
        done,
        product,
      },
    },
  };
}
