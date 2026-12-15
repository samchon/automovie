import type {
  IAutoMovieHumanArmRootOval,
  IAutoMovieHumanDeltoidCap,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import { humanArmRootOvalAt } from "../../internal/arm/arm-root-oval/humanArmRootOvalAt";
import { humanArmRootOvalCurvature } from "../../internal/arm/arm-root-oval/humanArmRootOvalCurvature";
import { humanArmRootOvalOutline } from "../../internal/arm/arm-root-oval/humanArmRootOvalOutline";

/**
 * The arm's horizontal section at a height, the ellipse the arm's root is
 * made of, from the glenohumeral centre and the upper arm's girth radius.
 *
 * Below the glenohumeral centre the arm is a cylinder of radius R about an
 * axis abducted by the bind's angle from the vertical, so a horizontal cut is
 * an ellipse of forward half size R and lateral half size `R STRETCH`
 * (`AutoMovieHumanShoulderCap.STRETCH`) whose centre moves outward by
 * `tan(abduction)` and forward by the humerus' forward drift per mm of
 * descent, the arm prior's own bone. This is
 * the same size the arm's own construction reads the root from (its area
 * times the cosine of the bone's tilt is the circle's, generalization.md,
 * Arm and hand). Above the centre the deltoid cap takes over
 * (`AutoMovieHumanDeltoidCap`).
 */
export namespace AutoMovieHumanArmRootOval {
  /**
   * The ellipse at a height.
   *
   * @param input The centre, radius and cap.
   * @param y Height, mm.
   * @returns The ellipse, or null where the arm has no root (at and above the shoulder point).
   */
  export function at(
    input: IAutoMovieHumanArmRootOval.IInput,
    y: number,
  ): IAutoMovieHumanDeltoidCap.IOval | null {
    return humanArmRootOvalAt(input, y);
  }

  /**
   * The outline's lateral extreme at a height with its slope and curvature:
   * the arm's outer edge below the centre, the cap's fillet above it.
   *
   * @param input The centre, radius and cap.
   * @param y Height, mm.
   * @returns The extreme's jet.
   */
  export function outline(
    input: IAutoMovieHumanArmRootOval.IInput,
    y: number,
  ): IAutoMovieHumanTrunkSolve.IJet {
    return humanArmRootOvalOutline(input, y);
  }

  /**
   * The ellipse's curvature at its lateral extreme: `rz / rx^2`, 1/mm.
   *
   * @param oval The ellipse.
   * @returns The curvature.
   */
  export function curvature(oval: IAutoMovieHumanDeltoidCap.IOval): number {
    return humanArmRootOvalCurvature(oval);
  }
}
