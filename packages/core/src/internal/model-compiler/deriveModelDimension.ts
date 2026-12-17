import type { IAutoMovieModelLaw } from "@automovie/interface";

import { collectModelLawDimensions } from "./collectModelLawDimensions";
import { evaluateModelLaw } from "./evaluateModelLaw";

/**
 * Evaluate a law outside a draw: {@link evaluateModelLaw}.
 *
 * @throws {Error} If a dimension it reads is not given, or it has no finite
 *   value there.
 */
export function deriveModelDimension(
  { terms }: IAutoMovieModelLaw,
  values: Readonly<Record<string, number>>,
): number {
  const reads: Set<string> = new Set();
  collectModelLawDimensions(terms, reads);
  for (const name of reads)
    if (!Object.hasOwn(values, name))
      throw new Error(`the law reads ${name}, which is not given`);
  const value: number = evaluateModelLaw(terms, values);
  if (!Number.isFinite(value))
    throw new Error(
      `the law has no finite value at ${[...reads].map((name) => `${name} ${values[name]}`).join(", ")}`,
    );
  return value;
}
