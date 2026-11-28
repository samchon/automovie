import type { IAutoMovieRootSearch } from "@automovie/interface";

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
export namespace AutoMovieEngineIllinois {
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
    // A total function cannot report an evaluation failure.
    const found: IAutoMovieRootSearch = search(f, a, b, tolerance, iterations);
    return found.success ? found.value : null;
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
   * @param iterations Most steps; the last estimate is returned past them.
   * @returns The root; a `bracket` refusal when the ends do not bracket a sign
   *   change; or an `evaluation` refusal naming the unread argument.
   */
  export function search(
    f: (x: number) => number | null,
    a: number,
    b: number,
    tolerance: number,
    iterations: number,
  ): IAutoMovieRootSearch {
    let x0: number = a;
    let x1: number = b;
    const r0: number | null = f(x0);
    if (r0 === null) return { success: false, type: "evaluation", at: x0 };
    const r1: number | null = f(x1);
    if (r1 === null) return { success: false, type: "evaluation", at: x1 };
    let f0: number = r0;
    let f1: number = r1;
    if (f0 === 0) return { success: true, value: x0 };
    if (f1 === 0) return { success: true, value: x1 };
    // A product that underflows to zero brackets no sign change either.
    if (f0 * f1 >= 0) return { success: false, type: "bracket" };
    let side: number = 0;
    let x: number = x0;
    for (let i: number = 0; i < iterations; i++) {
      x = (x0 * f1 - x1 * f0) / (f1 - f0);
      const fx: number | null = f(x);
      if (fx === null) return { success: false, type: "evaluation", at: x };
      if (Math.abs(fx) <= tolerance) return { success: true, value: x };
      if (fx * f1 < 0) {
        // The root lies between x and x1: x0's end is replaced.
        x0 = x1;
        f0 = f1;
        x1 = x;
        f1 = fx;
        side = 0;
      } else {
        // x1's end is replaced while x0 stays: halve x0's value after the
        // second time it stays, the Illinois step.
        x1 = x;
        f1 = fx;
        if (side === -1) f0 /= 2;
        side = -1;
      }
    }
    return { success: true, value: x };
  }
}
