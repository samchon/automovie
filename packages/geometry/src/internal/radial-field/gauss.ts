import type { IGaussLegendreRule } from "../numeric-integration/IGaussLegendreRule";

/*
 * Integrate a polynomial over an interval, exact up to the degree of the rule.
 */
export function gauss(
  read: (t: number) => number,
  lo: number,
  hi: number,
  { nodes, weights }: IGaussLegendreRule,
): number {
  const count: number = nodes.length;
  const middle: number = (lo + hi) / 2;
  const half: number = (hi - lo) / 2;
  let sum: number = 0;
  // Nodes lie in mirrored pairs; the middle one of an odd count stands alone.
  for (let i: number = 0; 2 * i < count; i++) {
    const reach: number = half * nodes[i]!;
    const pair: number =
      2 * i + 1 === count
        ? read(middle)
        : read(middle + reach) + read(middle - reach);
    sum += weights[i]! * pair;
  }
  return half * sum;
}
