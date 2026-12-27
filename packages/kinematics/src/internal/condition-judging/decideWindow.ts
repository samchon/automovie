import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { answerMiss } from "./answerMiss";
import { mixMisses } from "./mixMisses";

/**
 * Find the leaves that decide a predicate where its answer does not change.
 *
 * Something true is decided by all of its parts, or by the cheapest true one of any.
 * Something false is decided by the part that is missed most of all parts, or least of any.
 * What is not known hangs on every part that is not known.
 *
 * @param cost Place of a leaf in the order in which leaves are asked.
 */
export function decideWindow(
  predicate: IMeasurePredicate,
  read: (leaf: IPredicateLeaf) => IEnclosed,
  cost: (leaf: IPredicateLeaf) => number,
): readonly IPredicateLeaf[] {
  const misses: Map<IMeasurePredicate, IEnclosed> = new Map();
  const minCosts: Map<IMeasurePredicate, number> = new Map();

  const evaluate = (node: IMeasurePredicate): IEnclosed => {
    const cached: IEnclosed | undefined = misses.get(node);
    if (cached !== undefined) return cached;
    if (!("of" in node)) {
      const value: IEnclosed = read(node);
      misses.set(node, value);
      minCosts.set(node, cost(node));
      return value;
    }
    const combined: IEnclosed = mixMisses(node.type, node.of.map(evaluate));
    misses.set(node, combined);
    minCosts.set(node, Math.min(...node.of.map((part) => minCosts.get(part)!)));
    return combined;
  };

  evaluate(predicate);

  const pick = (node: IMeasurePredicate): readonly IPredicateLeaf[] => {
    if (!("of" in node)) return [node];
    const answer: boolean | null = answerMiss(misses.get(node)!);
    const same: readonly IMeasurePredicate[] = node.of.filter(
      (part) => answerMiss(misses.get(part)!) === answer,
    );
    if (answer === null || (answer && node.type === "all"))
      return same.flatMap(pick);

    // The first of equal parts counts, so the answer does not depend on how they are gone through.
    let chosen: IMeasurePredicate | undefined;
    let bestKey: number = Infinity;
    for (const part of same) {
      let key: number;
      if (answer) key = minCosts.get(part)!;
      else {
        const { first, last } = misses.get(part)!;
        key =
          node.type === "all" ? -Math.max(first, last) : Math.max(first, last);
      }
      if (chosen === undefined || key < bestKey) {
        chosen = part;
        bestKey = key;
      }
    }
    return chosen ? pick(chosen) : [];
  };

  return pick(predicate);
}
