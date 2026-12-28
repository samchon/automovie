import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/**
 * The numbers of all parts of a statement, in the order of time: its own, and those of the parts
 * that go on with it after the exclusions of a relation.
 */
export function partsOfStatement(
  statements: readonly Pick<IAutoMovieResolvedStatement, "continues">[],
  statement: number,
): readonly number[] {
  const parts: number[] = [statement];
  for (let next: number = statement + 1; statements[next]?.continues; ++next)
    parts.push(next);
  return parts;
}
