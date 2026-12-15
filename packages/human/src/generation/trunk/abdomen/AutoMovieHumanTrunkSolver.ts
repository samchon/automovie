import type {
  IAutoMovieHumanTrunkSolution,
  IAutoMovieHumanTrunkSolver,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";

import { humanTrunkSolverConverge } from "../../../internal/trunk/trunk-solver/humanTrunkSolverConverge";
import { humanTrunkSolverReplay } from "../../../internal/trunk/trunk-solver/humanTrunkSolverReplay";
import { humanTrunkSolverSolve } from "../../../internal/trunk/trunk-solver/humanTrunkSolverSolve";

/**
 * The trunk solved from the person's inputs, the crotch height and the neck's
 * chain alone: the tapes and the paths closed together on its own surface
 * (`AutoMovieHumanTrunkClosure`), and the pieces the chains and the skeleton
 * are built from published. A tape and a path share sections, so two passes
 * close them together. Nothing here changes an input: a path built to its
 * definition that the skin cannot honour is the input's fault, which the
 * anatomy test reports.
 */
export namespace AutoMovieHumanTrunkSolver {
  /**
   * Solve the trunk.
   *
   * @param fixed The inputs, crotch height and neck chain.
   * @returns The column, landmarks, reliefs and shoulder pieces.
   */
  export function solve(
    fixed: IAutoMovieHumanTrunkSolver.IFixed,
  ): IAutoMovieHumanTrunkSolution {
    return humanTrunkSolverSolve(fixed);
  }

  /**
   * Close the tapes and the paths and give the state that closes them.
   *
   * @param fixed The inputs, crotch height and neck chain.
   * @returns The solved state.
   */
  export function converge(
    fixed: IAutoMovieHumanTrunkSolver.IFixed,
  ): IAutoMovieHumanTrunkState {
    return humanTrunkSolverConverge(fixed);
  }

  /**
   * The pieces of a solved state, without solving again: what a saved state
   * costs to read back.
   *
   * @param fixed The inputs, crotch height and neck chain.
   * @param st The solved state of `converge`.
   * @returns The column, landmarks, reliefs and shoulder pieces.
   */
  export function replay(
    fixed: IAutoMovieHumanTrunkSolver.IFixed,
    st: IAutoMovieHumanTrunkState,
  ): IAutoMovieHumanTrunkSolution {
    return humanTrunkSolverReplay(fixed, st);
  }
}
