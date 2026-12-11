import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/** Resolve a stock recipe whose fixed inputs belong to the package. */
export function requireStockArchetype<Value>(
  result: AutoMovieArchetype.IAdmission<Value>,
): Value {
  if (!result.success)
    throw new AggregateError(
      result.errors,
      result.errors.map((error) => `${error.path}: ${error.reason}`).join("\n"),
    );
  return result.value;
}
