import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IEasedStep } from "./IEasedStep";
import { easedProduct } from "./easedProduct";
import { easedShare } from "./easedShare";
import { easedStep } from "./easedStep";
import { readEasedStep } from "./readEasedStep";

/** Shape a step and find where its target is met, or refuse a product that no share has. */
export function shapeEasedStep({
  peak,
  meets,
}: AutoMovieKinematicsEasedStep.IProps): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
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
  const step: IEasedStep = easedStep(peak);
  const share: number = meets.type === "share"
    ? meets.share
    : easedShare(step, meets.product);
  return {
    success: true,
    value: {
      ...step,
      greatest: readEasedStep(step, peak)[1],
      share,
      done: readEasedStep(step, share)[0],
      product: easedProduct(step, share),
    },
  };
}
