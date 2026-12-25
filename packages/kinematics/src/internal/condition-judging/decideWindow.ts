import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { listLeaves } from "../motion-measuring/listLeaves";
import { answerMiss } from "./answerMiss";
import { combineMisses } from "./combineMisses";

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
  if (!("of" in predicate)) return [predicate];
  const misses: ReadonlyMap<IMeasurePredicate, IEnclosed> = new Map(
    predicate.of.map((part) => [part, combineMisses(part, read)]),
  );
  const answer: boolean | null = answerMiss(combineMisses(predicate, read));
  const same: readonly IMeasurePredicate[] = predicate.of.filter(
    (part) => answerMiss(misses.get(part)!) === answer,
  );
  const into = (part: IMeasurePredicate): readonly IPredicateLeaf[] => decideWindow(
    part,
    read,
    cost,
  );
  if (answer === null || (answer &&
    predicate.type === "all"))
    return same.flatMap(into);

  // The first of equal parts counts, so the answer does not depend on how they are gone through.
  const weigh = (part: IMeasurePredicate): number => {
    if (answer) return Math.min(...listLeaves(part).map(cost));
    const { first, last } = misses.get(part)!;
    return predicate.type === "all"
      ? -Math.max(first, last)
      : Math.max(first, last);
  };
  const [chosen]: readonly IMeasurePredicate[] = [...same].sort((a, b) => {
    const [one, other] = [weigh(a), weigh(b)];
    return one === other ? 0 : one - other;
  });
  return chosen ? into(chosen) : [];
}
