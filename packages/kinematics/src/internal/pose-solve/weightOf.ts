import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/** Weight of a statement among those of its rank. What nobody states weighs 1. */
export function weightOf(
  { statements }: IAutoMovieResolvedStaging,
  number: number,
): number {
  const statement = statements[number]?.statement;
  return statement !== undefined && "weight" in statement
    ? (statement.weight ?? 1)
    : 1;
}
