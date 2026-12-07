import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { prepareHumanBodyFitRowsScaled } from "./prepareHumanBodyFitRowsScaled";
import { prepareHumanJacobianVelocityY } from "../arm-trajectory/kinematics/prepareHumanJacobianVelocityY";

/**
 * Read a support candidate's vertical derivative.
 *
 * The candidate rides its collider's bone.
 */
export function prepareHumanBodyFitRowsLow(
  fixed: Pick<IHumanBodyFitRowsStep, "units">,
): (
  step: Pick<IHumanBodyFitRowsStep, "at" | "motions">,
  c: number,
) => number[] {
  const scaled: ReturnType<typeof prepareHumanBodyFitRowsScaled> =
    prepareHumanBodyFitRowsScaled(fixed);
  return (
    { at, motions }: Pick<IHumanBodyFitRowsStep, "at" | "motions">,
    c: number,
  ): number[] => {
    const owner: (typeof at.owners)[number] = at.owners[at.of[c]!]!;
    const spot: (typeof at.spots)[number] = at.spots[c]!;
    return scaled(motions, (m: IAutoMovieMotionHumanJacobian.IMotion): number =>
      prepareHumanJacobianVelocityY(m.moves, owner)(m, spot),
    );
  };
}
