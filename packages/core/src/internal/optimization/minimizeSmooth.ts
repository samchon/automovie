import { searchWolfeStep } from "./searchWolfeStep";

/** A smooth function's value and gradient at one point. */
export interface ISmoothSample {
  readonly value: number;
  readonly gradient: readonly number[];
}

/** The largest component of the gradient at rest, the source's `gtol`. */
const FLAT: number = 1e-5;

/**
 * Walk from a first guess down to where a smooth function is level, or return
 * `null` where no step leads down.
 *
 * SciPy e29dcb65a2 (BSD-3-Clause), `scipy/optimize/_optimize.py`,
 * `_minimize_bfgs`, with its defaults: the method of Broyden, Fletcher,
 * Goldfarb and Shanno from a unit inverse Hessian. Its second line search, for
 * steps that the first refuses, is left out.
 */
export function minimizeSmooth(
  sample: (point: readonly number[]) => ISmoothSample,
  guess: readonly number[],
): number[] | null {
  const size: number = guess.length;
  const inverse: number[][] = guess.map((_, i) => guess.map((_, j) => Number(i === j)));
  let point: number[] = guess.slice();
  let { value, gradient } = sample(point);
  let before: number = value + Math.hypot(...gradient) / 2;
  for (let i: number = 0; i < 200 * size; ++i) {
    if (Math.max(...gradient.map(Math.abs)) <= FLAT) return point;
    const way: number[] = inverse.map((row) => -dot(row, gradient));
    const at = (step: number): number[] => point.map((x, j) => x + step * way[j]!);
    const slope: number = dot(gradient, way);
    const guessed: number = Math.min(1, 1.01 * 2 * (value - before) / slope);
    const step: number | null = searchWolfeStep(
      (step) => {
        const found: ISmoothSample = sample(at(step));
        return { value: found.value, slope: dot(found.gradient, way) };
      },
      { value, slope },
      guessed < 0 ? 1 : guessed,
    );
    if (step === null) return null;
    const next: number[] = at(step);
    const found: ISmoothSample = sample(next);
    const moved: number[] = way.map((x) => step * x);
    const turned: number[] = found.gradient.map((x, j) => x - gradient[j]!);
    before = value;
    ({ value, gradient } = found);
    point = next;
    updateInverse(inverse, moved, turned);
  }
  return Math.max(...gradient.map(Math.abs)) <= FLAT ? point : null;
}

/** `(I - ρ s yᵀ) H (I - ρ y sᵀ) + ρ s sᵀ`, in place. */
function updateInverse(
  inverse: number[][],
  moved: readonly number[],
  turned: readonly number[],
): void {
  const product: number = dot(turned, moved);
  // The source takes 1000 where the product vanishes.
  const rate: number = product === 0 ? 1000 : 1 / product;
  const pulled: number[] = inverse.map((row) => dot(row, turned));
  const bend: number = rate * rate * dot(turned, pulled) + rate;
  for (const [i, row] of inverse.entries())
    for (let j: number = 0; j < row.length; ++j)
      row[j]! += bend * moved[i]! * moved[j]! - rate * (moved[i]! * pulled[j]! + pulled[i]! * moved[j]!);
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, x, i) => sum + x * b[i]!, 0);
}
