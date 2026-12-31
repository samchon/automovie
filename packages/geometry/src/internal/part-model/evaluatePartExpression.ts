import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IModelMeasure } from "../model-draw/IModelMeasure";
import { modelArithmetic } from "../model-draw/modelArithmetic";

/**
 * Evaluate a numeric literal or symbolic quantity expression against bound values.
 *
 * Uses `modelArithmetic` for deterministic binary64 operations and unit consistency.
 */
export function evaluatePartExpression(
  expression: IAutoMovieModelDeclaration.IExpression<string>,
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  expectedUnit?: string,
  measures?: Map<object, IModelMeasure>,
): number {
  if (typeof expression === "number") return expression;
  const measure: IModelMeasure = modelArithmetic(
    expression,
    (quantity): IModelMeasure => {
      if (!Object.hasOwn(values, quantity.dimension))
        throw new RangeError(`Missing bound quantity "${quantity.dimension}".`);
      const value: number = values[quantity.dimension]!;
      const unit: string | undefined = Object.hasOwn(units, quantity.dimension)
        ? units[quantity.dimension]
        : undefined;
      return unit === undefined ? { value } : { value, unit };
    },
    undefined,
    measures ?? new Map(),
    expectedUnit,
  );
  if (
    expectedUnit !== undefined &&
    measure.unit !== undefined &&
    measure.unit !== expectedUnit
  )
    throw new RangeError(
      `Expected unit ${expectedUnit}, received ${measure.unit}.`,
    );
  // Only a literal has no unit. A measured ratio must stay dimensionless.
  return measure.value;
}
