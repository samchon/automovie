import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** Keep the arrival edge and both copies of its named moment for a point goal. */
export function arrivalGoal(resolved: IAutoMovieResolvedStatement): IAutoMovieResolvedStatement {
  const { statement, from } = resolved;
  if (statement.type !== "goal" || statement.when.type !== "interval") return resolved;
  const moments: Int32Array = resolved.moments.slice();
  moments[1] = moments[0]!;
  return {
    ...resolved,
    statement: { ...statement, when: { type: "moment", at: statement.when.from } },
    to: from,
    moments,
  };
}
