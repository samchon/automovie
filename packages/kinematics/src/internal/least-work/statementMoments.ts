import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * List the moments whose state a statement compares with, each once.
 *
 * Surfaces slip from where they met, so the begin of the relation is one of them.
 */
export function statementMoments(
  { statement, from }: IAutoMovieResolvedStatement,
  { values }: Pick<IAutoMovieResolvedReads.IStatement, "values">,
): readonly number[] {
  return [
    ...new Set([
      ...values.map(({ moment }: IAutoMovieResolvedReads.IValue): number => moment),
      ...(statement.type === "relation" && statement.meet === "surfaces" ? [from] : []),
    ]),
  ];
}
