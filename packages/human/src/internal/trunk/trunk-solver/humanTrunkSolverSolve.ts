import type {
  IAutoMovieHumanTrunkSolution,
  IAutoMovieHumanTrunkSolver,
} from "@automovie/interface";

import { humanTrunkSolverConverge } from "./humanTrunkSolverConverge";
import { humanTrunkSolverReplay } from "./humanTrunkSolverReplay";

/**
 * Solve the trunk.
 *
 * @param fixed The inputs, crotch height and neck chain.
 * @returns The column, landmarks, reliefs and shoulder pieces.
 */
export function humanTrunkSolverSolve(
  fixed: IAutoMovieHumanTrunkSolver.IFixed,
): IAutoMovieHumanTrunkSolution {
  if ((fixed.neck === undefined) === (fixed.neckBoundary === undefined))
    throw new Error(
      "Trunk preparation needs exactly one actual neck chain or original boundary",
    );

  return humanTrunkSolverReplay(fixed, humanTrunkSolverConverge(fixed));
}
