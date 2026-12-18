import type { IModelInequality } from "./IModelInequality";
import { MODEL_ROW_SMALL_TERM } from "./MODEL_ROW_SMALL_TERM";

/**
 * `row + factor * other`, in which `name` cancels. A coefficient left at or
 * below {@link MODEL_ROW_SMALL_TERM} is rounding and leaves the row.
 */
export function combineModelInequalities(
  row: IModelInequality,
  other: IModelInequality,
  factor: number,
  name: string,
): IModelInequality {
  const terms: Map<string, number> = new Map(row.terms);
  for (const [key, coefficient] of other.terms) {
    const sum: number = (terms.get(key) ?? 0) + factor * coefficient;
    if (key === name || Math.abs(sum) <= MODEL_ROW_SMALL_TERM)
      terms.delete(key);
    else terms.set(key, sum);
  }
  return {
    equality: row.equality,
    terms,
    constant: row.constant + factor * other.constant,
    rows: new Set([...row.rows, ...other.rows]),
  };
}
