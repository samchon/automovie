import type { IAutoMovieRootSearch } from "@automovie/interface";

import { findIllinoisRoot } from "../../internal/numeric-search/findIllinoisRoot";
import { searchIllinoisRoot } from "../../internal/numeric-search/searchIllinoisRoot";

/**
 * A root of a continuous function inside a bracket by the Illinois rule: regula
 * falsi that halves the stored value of the end kept twice in a row, improving
 * the one-sided stagnation of plain regula falsi. The familiar superlinear
 * order concerns a sufficiently regular simple root, not every continuous
 * residual (Dowell and Jarratt, A modified regula falsi method for computing
 * the root of an equation, BIT 11, 1971).
 *
 * The bracket's ends must give values of opposite signs (or one zero), and the
 * root found stays inside it, so a monotone function gives its one root.
 */
export namespace AutoMovieGeometryIllinois {
  /**
   * The root in `[a, b]` of a function that reads at every argument.
   *
   * @param f The function.
   * @param a One end of the bracket.
   * @param b The other end.
   * @param tolerance Largest accepted `|f|` at the root, in `f`'s units.
   * @param iterations Most steps; the last estimate is returned past them.
   * @returns The root, or null when the ends do not bracket a sign change.
   */
  export function root(
    f: (x: number) => number,
    a: number,
    b: number,
    tolerance: number,
    iterations: number,
  ): number | null {
    return findIllinoisRoot(f, a, b, tolerance, iterations);
  }

  /**
   * The root in `[a, b]` of a function that may have no reading at an argument.
   * The same steps as {@link root} run, and the search stops at the first
   * argument whose reading is null.
   *
   * @param f The function, null where it has no reading.
   * @param a One end of the bracket.
   * @param b The other end.
   * @param tolerance Largest accepted `|f|` at the root, in `f`'s units.
   * @param iterations Most steps.
   * @returns The root; a `bracket` refusal when the ends do not bracket a sign
   *   change; an `evaluation` refusal naming the unread argument; or a `limit`
   *   refusal with the last estimate and the bracket that is left.
   */
  export function search(
    f: (x: number) => number | null,
    a: number,
    b: number,
    tolerance: number,
    iterations: number,
  ): IAutoMovieRootSearch {
    return searchIllinoisRoot(f, a, b, tolerance, iterations);
  }
}
