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
export function easedShare(step: IEasedStep, product: number): number {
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
    let high: number = share;
    let delta: number = Math.max(Number.MIN_VALUE, Math.abs(share) * Number.EPSILON);
    let low: number = Math.max(lowerBound, high - delta);
    while (low > lowerBound && easedProduct(step, low) < product) {
      high = low;
      delta *= 2;
      low = Math.max(lowerBound, high - delta);
    }
    while (high - low > ROOT_CLOSENESS) {
      const middle: number = (low + high) / 2;
      if (middle === low || middle === high) break;
      if (easedProduct(step, middle) >= product) low = middle;
      else high = middle;
    }
    return low;
  }
  return share;
}

/** Solve `v²(3 - c v) = r` on `[sqrt(r/3), min(limit, 2/c)]` by safeguarded Newton. */
function solveCubicBranch(c: number, r: number, limit: number): number {
  if (r <= 0) return 0;
  let low: number = Math.sqrt(r / 3);
  let high: number = Math.min(limit, 2 / c);
  if (low >= high || high * high * (3 - c * high) <= r) return high;
  const inflection: number = 1 / c;
  if (low < inflection && inflection < high) {
    const atInflection: number = inflection * inflection * (3 - c * inflection) - r;
    if (atInflection === 0) return inflection;
    if (atInflection > 0) high = inflection;
    else low = inflection;
  }
  let v: number = low;
  for (let iteration: number = 0; iteration < MAX_ITERATIONS; ++iteration) {
    const value: number = v * v * (3 - c * v) - r;
    if (value === 0) break;
    if (value < 0) low = v;
    else high = v;
    if (high - low <= CUBIC_TOLERANCE * high) break;
    const slope: number = 3 * v * (2 - c * v);
    const delta: number = slope > 0 ? value / slope : Infinity;
    const next: number = v - delta;
    if (Math.abs(delta) <= CUBIC_TOLERANCE * Math.max(v, CUBIC_TOLERANCE)) {
      if (next > low && next < high) v = next;
      break;
    }
    if (next > low && next < high) v = next;
    else if (next >= high && v !== high) v = high;
    else {
      const middle: number = (low + high) / 2;
      if (middle === low || middle === high) break;
      v = middle;
    }
  }
  return v;
}

/** Relative convergence tolerance for the cubic branch root. */
const CUBIC_TOLERANCE: number = 1e-15;

/** Iteration cap for the safeguarded cubic Newton solve. */
const MAX_ITERATIONS: number = 64;
