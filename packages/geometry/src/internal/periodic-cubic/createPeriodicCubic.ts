import type { IAutoMoviePeriodicCubic } from "../../geometry/construction/IAutoMoviePeriodicCubic";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IOutwardInterval } from "../outward-interval/IOutwardInterval";
import { encloseOutwardInterval } from "../outward-interval/encloseOutwardInterval";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { enclosePeriodicCubicSpan } from "./enclosePeriodicCubicSpan";
import { periodicCubicCell } from "./periodicCubicCell";

/**
 * Prepare the periodic cubic's cyclic curvatures, then read its value at a phase
 * or enclose its range outward.
 *
 * Every row of their equations is `1, 4, 1`. With the root `z = √3 - 2` of
 * `z² + 4 z + 1` that is `-(1 - z S⁻¹)(1 - z S) / z` for the step `S` to the next
 * knot, so one run forward and one run back solve them.
 *
 * Throws for samples so large that the solve or a reading could leave binary64.
 *
 * @reference [Unser 1999, Splines: a perfect fit for signal and image processing](https://doi.org/10.1109/79.799930): the two recursions of the cubic spline's inverse filter.
 */
export function createPeriodicCubic(
  samples: readonly number[],
): IAutoMoviePeriodicCubic.IPrepared {
  const values: number[] = Array.from(samples);
  const m: number = values.length;
  const h: number = (2 * Math.PI) / m;
  const extent: number = values.reduce(
    (most: number, value: number): number => Math.max(most, Math.abs(value)),
    0,
  );
  // Bounds every term below: the right side is at most 24 extent / h^2, its
  // runs 33, and a reading's terms 24 extent / h or 25 extent. Detects overflow
  // of the solve's own arithmetic, not an invalid input.
  if (overflowsBinary64((160 * extent * Math.max(1, h)) / (h * h)))
    throw new Error("Periodic cubic must stay within binary64");
  /** Read the value after knot `j`, wrapped periodically. */
  function following(j: number): number {
    return values[j + 1 < m ? j + 1 : 0]!;
  }
  const right: number[] = values.map(
    (value: number, j: number): number =>
      (6 * (following(j) - 2 * value + values[j > 0 ? j - 1 : m - 1]!)) / (h * h),
  );
  const M: number[] = runRoundCycle(runRoundCycle(right, 1), -1).map(
    (value: number): number => -ROOT * value,
  );
  const slopes: number[] = M.map((a: number, j: number): number =>
    (following(j) - values[j]!) / h - (h * (2 * a + M[(j + 1) % m]!)) / 6,
  );
  const divisor: number = 6 * h;
  let enclosure: readonly [number, number] | undefined;

  /** Read the value at a phase, through its rounded phase cell. */
  function at(psi: number): number {
    const x: number = positiveModulo(psi, 2 * Math.PI);
    const j: number = Math.min(m - 1, Math.floor(x / h));
    const t: number = x - j * h;
    const a: number = M[j]!;
    const b: number = M[(j + 1) % m]!;
    return values[j]! + t * (slopes[j]! + t * (a / 2 + (t * (b - a)) / divisor));
  }

  /**
   * Enclose the cubic's range.
   *
   * A failure leaves the value reader unchanged.
   */
  function range(): readonly [number, number] {
    if (enclosure !== undefined) return enclosure;
    try {
      if (m < 3)
        throw new Error("needs at least three controls and curvatures");
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let j: number = 0; j < m; j++) {
        const a: number = M[j]!;
        const b: number = M[(j + 1) % m]!;
        const span: IOutwardInterval = enclosePeriodicCubicSpan(
          values[j]!,
          slopes[j]!,
          a / 2,
          b - a,
          divisor,
          periodicCubicCell(j, m, h),
        );
        low = Math.min(low, span[0]);
        high = Math.max(high, span[1]);
      }
      enclosure = Object.freeze(encloseOutwardInterval(low, high));
      return enclosure;
    } catch (error) {
      throw new Error(
        "periodic cubic range unavailable: " +
          (error instanceof Error ? error.message : String(error)),
      );
    }
  }
  return { at, range };
}

/** Root of `z² + 4 z + 1` within the unit circle. */
const ROOT: number = Math.sqrt(3) - 2;

/** Solve `u[j] - ROOT u[j - step] = values[j]` round a cycle. */
function runRoundCycle(values: readonly number[], step: 1 | -1): number[] {
  const m: number = values.length;
  const last: number = step > 0 ? m - 1 : 0;
  // What comes round to the first knot is the sum of all values, each fainter by the way it came.
  let power: number = 1;
  let come: number = 0;
  for (let k: number = 0; k < m; ++k) {
    come += power * values[last - step * k]!;
    power *= ROOT;
  }
  const result: number[] = new Array<number>(m);
  let before: number = come / (1 - power);
  for (let j: number = m - 1 - last; j >= 0 && j < m; j += step) {
    before = values[j]! + ROOT * before;
    result[j] = before;
  }
  return result;
}
