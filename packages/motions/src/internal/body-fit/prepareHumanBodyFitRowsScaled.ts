import type { IAutoMovieVector3 } from "@automovie/interface";

import type { prepareHumanJacobianVelocityY } from "../arm-trajectory/kinematics/prepareHumanJacobianVelocityY";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";

/** Read each derivative in millimetres per solved unit. */
export function prepareHumanBodyFitRowsScaled(
  units: readonly number[],
  active: readonly number[],
  rate: ReturnType<typeof prepareHumanJacobianVelocityY>,
): (
  motions: IHumanBodyFitRowsStep["motions"],
  point: IAutoMovieVector3,
) => number[] {
  return (
    motions: IHumanBodyFitRowsStep["motions"],
    point: IAutoMovieVector3,
  ): number[] => {
    const row: number[] = new Array<number>(units.length).fill(0);
    for (const i of active)
      row[i] = rate(motions[i]!, point) * units[i]! * HUMAN_BODY_FIT_MM;
    return row;
  };
}
