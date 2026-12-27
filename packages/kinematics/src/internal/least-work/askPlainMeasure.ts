import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/**
 * Take the statements with one of them asked for nothing but its measure, where it wants how fast a
 * distance or an angle changes. `null` for every other statement.
 *
 * The change of the measure is then read as the drift of a goal without a bound.
 */
export function askPlainMeasure(
  statements: readonly IAutoMovieResolvedStatement[],
  number: number,
): readonly IAutoMovieResolvedStatement[] | null {
  const one: IAutoMovieResolvedStatement = statements[number]!;
  const { statement } = one;
  if (
    statement.type !== "goal" ||
    statement.aim.type !== "measure" ||
    statement.aim.measure.type !== "rate"
  )
    return null;
  const { aim } = statement;
  const inner = statement.aim.measure.of;
  if (inner.type !== "distance" && inner.type !== "angle") return null;
  const plain: IAutoMovieResolvedStatement = {
    ...one,
    statement: { ...statement, aim: { ...aim, measure: inner, within: {} } },
  };
  return statements.map((other, index) => (index === number ? plain : other));
}
