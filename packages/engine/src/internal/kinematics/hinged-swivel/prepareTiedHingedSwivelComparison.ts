import type { IHingedSwivelComparisonScore } from "./IHingedSwivelComparisonScore";
import { readExactHingedSwivelDeviation } from "./readExactHingedSwivelDeviation";
import { prepareHingedSwivelRank } from "./prepareHingedSwivelRank";
import { readHingedSwivelSecondKey } from "./readHingedSwivelSecondKey";

/**
 * Prepare a tie width for whether a is strictly ahead of b with their
 * overshoots tied: by the deviation, its bucket under a tie width, then the
 * second key.
 */
export function prepareTiedHingedSwivelComparison(
  tie?: number,
): (a: IHingedSwivelComparisonScore, b: IHingedSwivelComparisonScore) => boolean {
  if (tie === undefined)
    return (a: IHingedSwivelComparisonScore, b: IHingedSwivelComparisonScore): boolean => {
    const early: number | undefined =
        a.deviation < b.deviation ? readExactHingedSwivelDeviation(a) : undefined;
    if (early !== undefined && early < b.deviation) return true;
    const theirs: number = readExactHingedSwivelDeviation(b);
    if (a.exact !== undefined && a.deviation >= theirs) return false;
    return (early ?? readExactHingedSwivelDeviation(a)) < theirs;
  };

  // With a tie width the deviation is compared by its bucket of that width,
  // which is a total preorder: a band around each pair (`|a - b| <= tie`) is
  // not transitive, so the candidate a fold kept depended on the order the
  // candidates were met in. A bound's bucket never exceeds its exact value's.
  const rank: (deviation: number) => number = prepareHingedSwivelRank(tie);
  return (a: IHingedSwivelComparisonScore, b: IHingedSwivelComparisonScore): boolean => {
    const early: number | undefined =
      a.deviation < b.deviation ? rank(readExactHingedSwivelDeviation(a)) : undefined;
    if (early !== undefined && early < rank(b.deviation)) return true;
    const theirs: number = rank(readExactHingedSwivelDeviation(b));
    if (a.exact !== undefined && rank(a.deviation) > theirs) return false;
    const mine: number = early ?? rank(readExactHingedSwivelDeviation(a));
    if (mine !== theirs) return mine < theirs;
    return readHingedSwivelSecondKey(a) < readHingedSwivelSecondKey(b);
  };
}
