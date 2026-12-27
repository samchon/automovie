import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { mixMisses } from "./mixMisses";

/** By how much a predicate is missed, from the misses of its leaves by the rule of {@link mixMisses}. */
export function combineMisses(
  predicate: IMeasurePredicate,
  read: (leaf: IPredicateLeaf) => IEnclosed,
): IEnclosed {
  return "of" in predicate
    ? mixMisses(
        predicate.type,
        predicate.of.map((part) => combineMisses(part, read)),
      )
    : read(predicate);
}
