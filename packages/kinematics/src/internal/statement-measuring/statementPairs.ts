import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";

/** Keep the original indices used in rows and missing-pose findings. */
export function statementPairs(
  solids: AutoMovieKinematicsStatementMeasuring.ISolids,
  statement: number,
): number[] {
  const numbers: number[] = [];
  for (let number: number = 0; number < solids.pairs.length; ++number)
    if (solids.pairs[number]!.statement === statement) numbers.push(number);
  return numbers;
}
