import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { prepareHumanBodyFitRowsLow } from "./prepareHumanBodyFitRowsLow";

/**
 * Build clearance rows for the supplied support candidates.
 *
 * Each candidate keeps its own height and derivative in the fit.
 */
export function prepareHumanBodyFitFloorRows(
  fixed: Pick<IHumanBodyFitRowsStep, "units" | "index">,
): (
  step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "price">,
  rowed: readonly number[],
) => IHumanBodyFitRowsRead[] {
  const all: readonly number[] = fixed.index;
  const low: ReturnType<typeof prepareHumanBodyFitRowsLow> =
    prepareHumanBodyFitRowsLow(fixed);
  return (
    step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "price">,
    rowed: readonly number[],
  ): IHumanBodyFitRowsRead[] =>
    Array.from(
      rowed,
      (s: number): IHumanBodyFitRowsRead => ({
        row: {
          key: `low:${s}`,
          index: all,
          coef: low(step, s),
          l: (-step.at.heights[s]! - HUMAN_BODY_FIT_BAND) * HUMAN_BODY_FIT_MM,
          u: Infinity,
          weight: step.price,
        },
        f: prepareHeight(s),
      }),
    );
}

/**
 * A support candidate's height.
 * Parameter s: The candidate.
 * Returns: The reader of its height at a reading.
 */
function prepareHeight(s: number): (r: IHumanBodyFitRowsReading) => number {
  return (r: IHumanBodyFitRowsReading): number => r.heights[s]!;
}
