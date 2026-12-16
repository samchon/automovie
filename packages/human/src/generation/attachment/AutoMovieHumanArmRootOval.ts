import type {
  IAutoMovieHumanArmRootOval,
  IAutoMovieHumanDeltoidCap,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import { humanArmRootOvalAt } from "../../internal/arm/arm-root-oval/humanArmRootOvalAt";
import { humanArmRootOvalCurvature } from "../../internal/arm/arm-root-oval/humanArmRootOvalCurvature";
import { humanArmRootOvalOutline } from "../../internal/arm/arm-root-oval/humanArmRootOvalOutline";

/**
 * Horizontal cut through the humeral cylinder and its deltoid continuation.
 * The bind axis controls the centre drift and the orientation of the ellipse.
 */
export namespace AutoMovieHumanArmRootOval {
  /**
   * The ellipse at a height.
   *
   * @param input The centre, radius and cap.
   * @param y Height, mm.
   * @returns The ellipse, or null where the arm has no root (at and above the shoulder point).
   * @throws {RangeError} For a non-descending humerus, invalid height or unusable radius.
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
   * Curvature at the lateral extreme, in inverse millimetres.
   *
   * @param oval The ellipse.
   * @returns The curvature.
   */
  export function curvature(oval: IAutoMovieHumanDeltoidCap.IOval): number {
    return humanArmRootOvalCurvature(oval);
  }
}
