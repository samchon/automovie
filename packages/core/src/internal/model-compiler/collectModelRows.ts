import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { IModelRange } from "./IModelRange";
import type { IModelRow } from "./IModelRow";

/** The rows whose every dimension this variant has. */
export function collectModelRows(
  constraints: readonly IAutoMovieModelConstraint[],
  ranges: ReadonlyMap<string, IModelRange>,
): IModelRow[] {
  const rows: IModelRow[] = [];
  for (const constraint of constraints) {
    const terms: [string, number][] = [];
    for (const [name, coefficient] of Object.entries(constraint.terms))
      if (coefficient !== undefined && coefficient !== 0)
        terms.push([name, coefficient]);
    if (terms.every(([name]: [string, number]): boolean => ranges.has(name)))
      rows.push({
        terms,
        minimum: constraint.minimum ?? -Infinity,
        maximum: constraint.maximum ?? Infinity,
        reason: constraint.reason,
      });
  }
  return rows;
}
