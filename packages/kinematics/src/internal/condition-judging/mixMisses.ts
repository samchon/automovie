import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";

/**
 * By how much several parts are missed together: all of them by the greatest miss among them, any of them by the least one.
 *
 * Because each miss is a share of its own tolerance, metres and newtons are never compared. Both rules keep the order of
 * numbers, so they hold for bounds as for values, and the answers follow the logic of three values: something false decides
 * `all`, something true decides `any`, and what is not known stays so.
 */
export function mixMisses(
  type: Extract<IMeasurePredicate, { readonly of: unknown }>["type"],
  parts: readonly IEnclosed[],
): IEnclosed {
  const mix = (key: keyof IEnclosed): number => {
    const values: readonly number[] = parts.map((part) => part[key]);
    return type === "all"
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
