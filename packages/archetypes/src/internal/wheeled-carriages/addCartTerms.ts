import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ICartTerms } from "./ICartTerms";

/** Combine the contributions to each dimension in one constraint coefficient. */
export function addCartTerms(
  ...rows: readonly (readonly [factor: number, terms: ICartTerms])[]
): ICartTerms {
  const total: Partial<Record<AutoMovieArchetypeCart.Dimension, Factor>> = {};
  for (const [factor, terms] of rows)
    for (const [key, value] of Object.entries(terms) as [AutoMovieArchetypeCart.Dimension, Factor][]) {
      const contribution = scaled<never>(factor, value);
      const prior = total[key];
      total[key] = prior === undefined ? contribution : sum<never>(prior, contribution);
    }
  return total;
}

type Factor = IAutoMovieModelDeclaration.IExpression<never>;
