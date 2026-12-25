import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartTerms } from "./ICartTerms";

/** Several measures, each times its factor, as one; a dimension that cancels goes. */
export function addCartTerms(
  ...rows: readonly (readonly [factor: number, terms: ICartTerms])[]
): ICartTerms {
  const total: Partial<Record<AutoMovieArchetypeCart.Dimension, number>> = {};
  for (const [factor, terms] of rows)
    for (const [key, value] of Object.entries(terms) as [
      AutoMovieArchetypeCart.Dimension,
      number,
    ][]) {
      const next: number = (total[key] ?? 0) + factor * value;
      if (next === 0) delete total[key];
      else total[key] = next;
    }
  return total;
}
