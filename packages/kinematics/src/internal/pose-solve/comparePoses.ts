import type { IPoseMiss } from "./IPoseMiss";
import type { IPoseState } from "./IPoseState";
import { compareMisses } from "./compareMisses";

/**
 * Whether pose `a` is better than pose `b`: it misses less, or as much and costs less.
 *
 * @param gathered How many of the first ranks count together, or 0 to go by their order.
 */
export function comparePoses(
  a: Pick<IPoseState, "misses" | "ease">,
  b: Pick<IPoseState, "misses" | "ease">,
  gathered: number,
): boolean {
  const found: number = compareMisses(a.misses, b.misses, gathered);
  if (found !== 0) return found > 0;
  if (a.ease.cost < b.ease.cost * (1 - EASIER) - NOTHING) return true;
  const sum = (misses: readonly IPoseMiss[]): number => misses.reduce(
    (all: number, one: IPoseMiss): number => all + one.sum,
    0,
  );
  return a.ease.cost <= b.ease.cost * (1 +
    DEARER) &&
    sum(a.misses) < sum(b.misses) / 2;
}

/** Part of the cost by which an easier pose has to be easier. */
const EASIER: number = 1e-3;

/** Part of the cost that a pose may cost more when it misses less than half as much. */
const DEARER: number = 0.01;

/** Cost below which nothing is saved. */
const NOTHING: number = 1e-12;
