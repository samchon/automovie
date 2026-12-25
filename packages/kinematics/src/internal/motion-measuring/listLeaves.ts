import type { IMeasurePredicate } from "./IMeasurePredicate";
import type { IPredicateLeaf } from "./IPredicateLeaf";

/** The leaves of a predicate in the order of its declaration. */
export function listLeaves(
  predicate: IMeasurePredicate,
): readonly IPredicateLeaf[] {
  return "of" in predicate ? predicate.of.flatMap(listLeaves) : [predicate];
}
