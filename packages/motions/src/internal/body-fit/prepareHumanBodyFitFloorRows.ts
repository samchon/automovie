import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import {
  prepareHeight,
} from "./prepare-human-body-fit-floor-rows/prepareHeight";
import type { prepareHumanBodyFitRowsLow } from "./prepareHumanBodyFitRowsLow";

/**
 * Build clearance rows for the supplied support candidates.
 *
 * Each candidate keeps its own height and derivative in the fit.
 */
export function prepareHumanBodyFitFloorRows(
  index: readonly number[],
  low: ReturnType<typeof prepareHumanBodyFitRowsLow>,
): (
  step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "price">,
  rowed: readonly number[],
) => IHumanBodyFitRowsRead[] {
  return (
    step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "price">,
    rowed: readonly number[],
  ): IHumanBodyFitRowsRead[] =>
    Array.from(
      rowed,
      (s: number): IHumanBodyFitRowsRead => ({
        row: {
          key: `low:${s}`,
          index,
          coef: low(step, s),
          l: (-step.at.heights[s]! - HUMAN_BODY_FIT_BAND) * HUMAN_BODY_FIT_MM,
          u: Infinity,
          weight: step.price,
        },
        f: prepareHeight(s),
      }),
    );
}
