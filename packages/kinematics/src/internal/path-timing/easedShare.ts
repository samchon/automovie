import type { IEasedStep } from "./IEasedStep";
import { ROOT_CLOSENESS } from "./ROOT_CLOSENESS";
import { easedProduct } from "./easedProduct";

/**
 * The share at which a step has a product.
 *
 * The product falls from the first bend to the end, so one share has it. Both the
 * middle piece and the last piece reduce `x * s'(x) / s(x) = q` to `v²(3 - c v) = r`
 * on the strictly increasing branch `0 <= v <= 2 / c`.
 *
 * @param product 0 to 3. At 3 the first bend is the answer, the last share that has
 *   it.
 */
export function easedShare(
  step: IEasedStep,
  product: number,
  shareTolerance?: number,
): number {
  const [first, second]: readonly [number, number] = step.bends;
  if (product <= 0) return 1;
  if (product >= 3) return first;
  const bendProduct: number = easedProduct(step, second);
  if (product === bendProduct) return second;

  let lowerBound: number;
  let share: number;
  if (product > bendProduct) {
    lowerBound = first;
    const v: number = solveCubicBranch(
      product,
      ((3 - product) * (second - first) * (1 - first)) / second,
      (second - first) / second,
    );
    share = Math.min(second, Math.max(first, first / (1 - v)));
  } else {
    lowerBound = second;
    const v: number = solveCubicBranch(
      3 - product,
      product * (1 - first) * (1 - second),
      1 - second,
    );
    share = Math.min(1, Math.max(second, 1 - v));
  }

  // Keep the lower side of the decreasing product on the actual step evaluation.
  if (share > lowerBound && easedProduct(step, share) < product) {
    const stop: number =
      shareTolerance !== undefined && shareTolerance > 0
        ? shareTolerance
        : ROOT_CLOSENESS;
    let high: number = share;
    let delta: number = Math.max(Number.MIN_VALUE, share * Number.EPSILON);
    let low: number = Math.max(lowerBound, high - delta);
    while (low > lowerBound && easedProduct(step, low) < product) {
      high = low;
      delta *= 2;
      low = Math.max(lowerBound, high - delta);
    }
    while (high - low > stop) {
      const middle: number = (low + high) / 2;
      if (middle === low || middle === high) break;
      if (easedProduct(step, middle) >= product) low = middle;
      else high = middle;
    }
    return low;
  }
  return share;
}

/**
 * Direct root of `v²(3 - c v) = r` on `0 <= v <= min(limit, 2 / c)`.
 *
 * Scaling `w = c v` reduces the equation to `w²(3 - w) = p` on `[0, 2]` with `p = c² r`.
 * Two matched asymptotic seeds around `p = 0` and `p = 4` start within `0.075` everywhere,
 * so two fixed Halley steps and one Newton polish reach full float64 precision without
 * loops or transcendentals.
 */
function solveCubicBranch(c: number, r: number, limit: number): number {
  if (r <= 0) return 0;
  const ceiling: number = Math.min(limit, 2 / c);
  const p: number = c * c * r;
  if (p >= 4) return ceiling;
  let w: number;
  if (p <= 2) {
    const s: number = Math.sqrt(p / 3);
    w = s / (1 - s / 6);
  } else {
    const s: number = Math.sqrt((4 - p) / 3);
    w = 2 - s * (1 + s / 6);
  }
  // Two cubic-convergence Halley steps.
  for (let step: number = 0; step < 2; ++step) {
    const f: number = w * w * (3 - w) - p;
    const fp: number = 3 * w * (2 - w);
    const denom: number = 2 * fp * fp - f * 6 * (1 - w);
    if (denom > 0) {
      const next: number = w - (2 * f * fp) / denom;
      if (next > 0 && next < 2) w = next;
    }
  }
  const f: number = w * w * (3 - w) - p;
  const fp: number = 3 * w * (2 - w);
  if (fp > 0) {
    const next: number = w - f / fp;
    if (next > 0 && next < 2) w = next;
  }
  return Math.min(ceiling, w / c);
}
