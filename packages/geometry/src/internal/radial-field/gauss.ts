import type { IGaussLegendreRule } from "../numeric-integration/IGaussLegendreRule";
import { gaussLegendreRule } from "../numeric-integration/gaussLegendreRule";

/*
 * Integrate a polynomial of degree at most `2 count - 1` over an interval.
 */
export function gauss(
  read: (t: number) => number,
  lo: number,
  hi: number,
  count: number,
): number {
  const middle: number = (lo + hi) / 2;
  const half: number = (hi - lo) / 2;
  const rule: IGaussLegendreRule = gaussLegendreRule(count);
  let sum: number = 0;
  // Nodes lie in mirrored pairs; the middle one of an odd count stands alone.
  for (let i: number = 0; 2 * i < count; i++) {
    const reach: number = half * rule.nodes[i]!;
    const pair: number =
      2 * i + 1 === count
        ? read(middle)
        : read(middle + reach) + read(middle - reach);
    sum += rule.weights[i]! * pair;
  }
  return half * sum;
}
