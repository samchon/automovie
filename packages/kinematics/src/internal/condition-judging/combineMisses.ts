import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";

/**
 * By how much a predicate is missed, from the misses of its leaves.
 *
 * All parts together are missed by the greatest miss among them, and any of them by the
 * least one. Because each miss is a share of its own tolerance, metres and newtons are never
 * compared. Both rules keep the order of numbers, so they hold for bounds as for values, and
 * the answers follow the logic of three values: something false decides `all`, something true
 * decides `any`, and what is not known stays so.
 */
export function combineMisses(
  predicate: IMeasurePredicate,
  read: (leaf: IPredicateLeaf) => IEnclosed,
): IEnclosed {
  if (!("of" in predicate)) return read(predicate);
  const parts: readonly IEnclosed[] = predicate.of.map((part) =>
    combineMisses(part, read),
  );
  const mix = (key: keyof IEnclosed): number => {
    const values: readonly number[] = parts.map((part) => part[key]);
    return predicate.type === "all"
      ? Math.max(0, ...values)
      : Math.min(Infinity, ...values);
  };
  return {
    least: mix("least"),
    most: mix("most"),
    first: mix("first"),
    last: mix("last"),
  };
}
