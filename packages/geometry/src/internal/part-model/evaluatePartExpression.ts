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
  fallback?: ((name: string) => { readonly value: number; readonly unit?: string } | undefined) | {
    readonly values: Readonly<Record<string, number>>;
    readonly units: Readonly<Record<string, string>>;
  },
): number {
  if (typeof expression === "number") return expression;
  const measure: IModelMeasure = modelArithmetic(
    expression,
    (quantity): IModelMeasure => {
      const { dimension } = quantity;
      let source = values;
      let labels = units;
      if (fallback && !Object.hasOwn(values, dimension) && !Object.hasOwn(units, dimension)) {
        if (typeof fallback === "function") {
          const bound = fallback(dimension);
          if (bound !== undefined) return bound;
        } else {
          source = fallback.values;
          labels = fallback.units;
        }
      }
      if (!Object.hasOwn(source, dimension))
        throw new RangeError(`Missing bound quantity "${quantity.dimension}".`);
      const value: number = source[dimension]!;
      const unit: string | undefined = Object.hasOwn(labels, dimension)
        ? labels[dimension]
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
