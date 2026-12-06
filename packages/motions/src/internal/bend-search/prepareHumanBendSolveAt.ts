import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanBendFixed as IFixed } from "./IHumanBendFixed";
import type { IHumanBendPlaced as IPlaced } from "./IHumanBendPlaced";
import type { IHumanBendGoal as IGoal } from "./IHumanBendGoal";
import {
  prepareHumanBendStrainSolver,
} from "./prepareHumanBendStrainSolver";
import type { IHumanBendArmPreset } from "./IHumanBendArmPreset";

/**
 * Prepare a single posture for several candidate wrist goals.
 *
 * Share the shoulder chain and placed collision profile. Read each wrist
 * position and optional hand rotation when requested.
 */
export function prepareHumanBendSolveAt(
  props: IFixed,
  preparePreset: IHumanBendArmPreset,
): (placed: IPlaced) => (goal: IGoal) => IAutoMovieVector3 {
  const solve: ReturnType<typeof prepareHumanBendStrainSolver> = prepareHumanBendStrainSolver(props, preparePreset);
  return (placed: IPlaced) => solve(placed, true);
}
