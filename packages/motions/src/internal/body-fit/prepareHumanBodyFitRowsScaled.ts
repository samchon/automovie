import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";

/** Read each derivative in millimetres per solved unit. */
export function prepareHumanBodyFitRowsScaled({
  units,
}: Pick<IHumanBodyFitRowsStep, "units">): (
  motions: IHumanBodyFitRowsStep["motions"],
  rate: (m: IAutoMovieMotionHumanJacobian.IMotion) => number,
) => number[] {
  return (
    motions: IHumanBodyFitRowsStep["motions"],
    rate: (m: IAutoMovieMotionHumanJacobian.IMotion) => number,
  ): number[] =>
    motions.map(
      (m: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
        rate(m) * units[i]! * HUMAN_BODY_FIT_MM,
    );
}
