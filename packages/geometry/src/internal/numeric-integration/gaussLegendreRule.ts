import type { IGaussLegendreRule } from "./IGaussLegendreRule";

const RULES: Map<number, IGaussLegendreRule> = new Map();

/**
 * The Gauss-Legendre rule of `count` nodes, exact for polynomials of degree at
 * most `2 count - 1`.
 *
 * The nodes are the roots of the Legendre polynomial. Newton steps from the
 * cosine estimate of each root run until a step no longer gets smaller. The
 * weight is `2 / ((1 - x^2) P'(x)^2)` (Davis and Rabinowitz, Methods of
 * Numerical Integration, 2.7). A rule is computed once per count.
 */
export function gaussLegendreRule(count: number): IGaussLegendreRule {
  const known: IGaussLegendreRule | undefined = RULES.get(count);
  if (known !== undefined) return known;
  const nodes: number[] = new Array<number>(count).fill(0);
  const weights: number[] = new Array<number>(count).fill(0);
  for (let i: number = 0; 2 * i < count; i++) {
    let x: number =
      2 * i + 1 === count
        ? 0
        : Math.cos((Math.PI * (i + 0.75)) / (count + 0.5));
    let slope: number = 0;
    let last: number = Infinity;
    for (;;) {
      let before: number = 1;
      let value: number = x;
      for (let k: number = 2; k <= count; k++) {
        const next: number = ((2 * k - 1) * x * value - (k - 1) * before) / k;
        before = value;
        value = next;
      }
      slope = (count * (before - x * value)) / (1 - x * x);
      const step: number = value / slope;
      if (!(Math.abs(step) < last)) break;
      last = Math.abs(step);
      x -= step;
    }
    const weight: number = 2 / ((1 - x * x) * slope * slope);
    nodes[i] = x === 0 ? 0 : -x;
    nodes[count - 1 - i] = x;
    weights[i] = weight;
    weights[count - 1 - i] = weight;
  }
  const rule: IGaussLegendreRule = { nodes, weights };
  RULES.set(count, rule);
  return rule;
}
