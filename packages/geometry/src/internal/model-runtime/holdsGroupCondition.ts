import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { evaluatePartExpression } from "../part-model/evaluatePartExpression";

/** Enclosing indices have already been substituted. No draw quantities are in scope. */
export function holdsGroupCondition(
  enabled: IAutoMovieModelDeclaration.IGroup["enabled"],
  producer: string,
  path: readonly (string | number)[],
  tell: (finding: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>) => void,
): boolean {
  if (enabled === undefined) return true;
  let value: number;
  try {
    value = evaluatePartExpression(enabled, {}, {}, "");
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    tell(familyFinding(producer, "range", [...path, "enabled"], null,
      error.message, "Use a constant dimensionless comparison."));
    return false;
  }
  if (value === 0 || value === 1) return value === 1;
  tell(familyFinding(producer, "range", [...path, "enabled"], value,
    "A group condition must give 0 or 1.", "Use a dimensionless comparison."));
  return false;
}
