import type { IAutoMovieHumanTrunkSolve } from "@automovie/interface";

import { HUMAN_TRUNK_SOLVE_STEPS } from "../../../internal/trunk/trunk-solve/HUMAN_TRUNK_SOLVE_STEPS";
import { humanTrunkSolveBisect } from "../../../internal/trunk/trunk-solve/humanTrunkSolveBisect";
import { humanTrunkSolveJet } from "../../../internal/trunk/trunk-solve/humanTrunkSolveJet";
import { humanTrunkSolvePrepareWindow } from "../../../internal/trunk/trunk-solve/humanTrunkSolvePrepareWindow";
import { humanTrunkSolveQuintic } from "../../../internal/trunk/trunk-solve/humanTrunkSolveQuintic";

/**
 * The small numerical rules the trunk's solves share: the bisection of a
 * monotone path and the smoothstep of a fade.
 */
export namespace AutoMovieHumanTrunkSolve {
  /** Bisections of a path's landmark: a landmark within a thousandth of its interval, well under the ISO 20685-1 error of any path. Conventional. */
  export const STEPS = HUMAN_TRUNK_SOLVE_STEPS;

  /**
   * The root of a monotone function over an interval.
   *
   * The function is called once more at the result, last, so a function that
   * stores its argument (a landmark the construction reads back) is left
   * holding the solution.
   *
   * @param lo Lower end of the interval.
   * @param hi Upper end of the interval.
   * @param f Function whose root is wanted, in the unit of its argument's path.
   * @param sign 1 when the function rises over the interval, -1 when it falls.
   * @returns The argument at which the function crosses zero, or an end of the interval when it does not.
   */
  export function bisect(
    lo: number,
    hi: number,
    f: IAutoMovieHumanTrunkSolve.BisectF,
    sign: 1 | -1,
  ): number {
    return humanTrunkSolveBisect(lo, hi, f, sign);
  }

  /**
   * Smootherstep window: 1 up to `from`, falling to 0 at `to`, flat to the
   * second derivative at both ends, so a displacement cut by it leaves no
   * line where it ends.
   *
   * @param from Where the window starts to fall.
   * @param to Where it has ended.
   * @returns The window's weight at a position in millimetres.
   */
  export function prepareWindow(
    from: number,
    to: number,
  ): (z: number) => number {
    return humanTrunkSolvePrepareWindow(from, to);
  }

  /**
   * A function with its first two derivatives by central differences over
   * 0.05 mm: the displacements are smooth closed forms, so the differences
   * carry the derivatives the sector joins need.
   *
   * @param f The function of z.
   * @returns The function returning `[f, f', f'']`.
   */
  export function jet(
    f: IAutoMovieHumanTrunkSolve.JetF,
  ): IAutoMovieHumanTrunkSolve.JetResult {
    return humanTrunkSolveJet(f);
  }

  /**
   * The quintic Hermite of a function between two ends that carry their
   * values, slopes and curvatures: the one-variable rule every outline piece
   * of the shoulders is built with, C2 at both ends by construction.
   *
   * @param a The jet at `y0`.
   * @param b The jet at `y1`.
   * @param y0 Start of the interval.
   * @param y1 End of the interval.
   * @param y Position in the interval.
   * @returns The function's jet at `y`.
   */
  export function quintic(
    a: IAutoMovieHumanTrunkSolve.IJet,
    b: IAutoMovieHumanTrunkSolve.IJet,
    y0: number,
    y1: number,
    y: number,
  ): IAutoMovieHumanTrunkSolve.IJet {
    return humanTrunkSolveQuintic(a, b, y0, y1, y);
  }
}
