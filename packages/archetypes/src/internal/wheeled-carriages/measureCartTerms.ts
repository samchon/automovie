import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ICartTerms } from "./ICartTerms";

/**
 * The expression that a sum of dimensions declares.
 *
 * @param terms At least one dimension.
 */
export function measureCartTerms(terms: ICartTerms): Sum {
  return (Object.entries(terms) as [Dimension, IAutoMovieModelDeclaration.IExpression<never>][])
    .map(([dimension, factor]): Sum => scaled(factor, quantity<Dimension>(dimension)))
    .reduce((total: Sum, one: Sum): Sum => sum(total, one));
}
type Dimension = AutoMovieArchetypeCart.Dimension;

type Sum = IAutoMovieModelDeclaration.IArithmetic<Dimension>;
