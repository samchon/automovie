
import type { IOutwardInterval } from "../outward-interval/IOutwardInterval";
import { encloseOutwardInterval } from "../outward-interval/encloseOutwardInterval";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { enclosePeriodicCubicSpan } from "./enclosePeriodicCubicSpan";
import { periodicCubicCell } from "./periodicCubicCell";
import type { IAutoMoviePeriodicCubic } from "../../geometry/construction/IAutoMoviePeriodicCubic";

/**
 * Prepare the periodic cubic's cyclic curvatures by Jacobi sweeps, then read
 * its value at a phase or enclose its range outward. The diagonal is twice the
 * sum of its row, so each sweep at least halves the error and 64 sweeps end
 * below binary64 rounding.
 */
export function createPeriodicCubic(
  values: readonly number[],
): IAutoMoviePeriodicCubic.IPrepared {
  const m: number = values.length;
  const h: number = (2 * Math.PI) / m;
  /** Read value `j`, wrapped periodically. */
  function y(j: number): number {
    return values[positiveModulo(j, m)]!;
  }
  const right: number[] = values.map(
    (_: number, j: number): number =>
      (6 * (y(j + 1) - 2 * y(j) + y(j - 1))) / (h * h),
  );
  let M: number[] = new Array<number>(m).fill(0);
  for (let sweep: number = 0; sweep < 64; ++sweep)
    M = M.map(
      (_: number, j: number): number =>
        (right[j]! - M[(j - 1 + m) % m]! - M[(j + 1) % m]!) / 4,
    );

  /** Read the value at a phase, through its rounded phase cell. */
  function at(psi: number): number {
    const x: number = positiveModulo(psi, 2 * Math.PI);
    const j: number = Math.min(m - 1, Math.floor(x / h));
    const t: number = x - j * h;
    const [a, b]: [number, number] = [M[j]!, M[(j + 1) % m]!];
    const slope: number = (y(j + 1) - y(j)) / h - (h * (2 * a + b)) / 6;
    return y(j) + t * (slope + t * (a / 2 + (t * (b - a)) / (6 * h)));
  }

  /**
   * Enclose the cubic's range.
   *
   * A failure leaves the value reader unchanged.
   */
  function range(): readonly [number, number] {
    try {
      if (m < 3)
        throw new Error("needs at least three controls and curvatures");
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let j: number = 0; j < m; j++) {
        const a: number = M[j]!;
        const b: number = M[(j + 1) % m]!;
        const slope: number = (y(j + 1) - y(j)) / h - (h * (2 * a + b)) / 6;
        const span: IOutwardInterval = enclosePeriodicCubicSpan(
          y(j),
          slope,
          a / 2,
          b - a,
          6 * h,
          periodicCubicCell(j, m, h),
        );
        low = Math.min(low, span[0]);
        high = Math.max(high, span[1]);
      }
      return encloseOutwardInterval(low, high);
    } catch (error) {
      throw new Error(
        "periodic cubic range unavailable: " +
          (error instanceof Error ? error.message : String(error)),
      );
    }
  }
  return { at, range };
}
