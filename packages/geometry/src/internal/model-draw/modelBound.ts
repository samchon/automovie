import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { IModelMeasure } from "./IModelMeasure";
import { modelArithmetic } from "./modelArithmetic";

/** Resolve a constant endpoint before any dimension is drawn. */
export function modelBound(
  expression: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IExpression<never>>,
  unit: AutoMovieModelUnit,
  constants?: Map<object, IModelMeasure>,
): IModelMeasure {
  const measure: IModelMeasure = modelArithmetic(expression, (): never => {
    throw new RangeError("A constant bound reads no dimension.");
  }, undefined, constants);
  if (measure.unit !== undefined && measure.unit !== unit)
    throw new RangeError(`The bound is in ${measure.unit || "a ratio"}, expected ${unit || "a ratio"}.`);
  return measure;
}
