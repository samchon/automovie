import type { IAutoMovieStagingCycle, IAutoMovieStagingStatement } from "@automovie/interface";

/**
 * Follow the ids of one occurrence to the declared statement, or `null` where one of
 * them is gone.
 *
 * The ids lead through groups, the members of cycles, and choices, whose groups have an
 * id of their own. A statement inside a group of a choice may be named with or without
 * the id of that group.
 *
 * @param generates When finding a report location, recognize the declaration of a
 *   generated statement only after trying the authored children.
 */
export function findDeclared(
  statements: readonly IAutoMovieStagingStatement[],
  path: readonly string[],
  generates?: (statement: IAutoMovieStagingStatement, rest: readonly string[]) => boolean,
): IAutoMovieStagingStatement | null {
  const [id, ...rest] = path;
  for (const statement of statements) {
    if (statement.id !== id) continue;
    if (rest.length === 0) return statement;
    if (statement.type === "group") {
      const child: IAutoMovieStagingStatement | null = findDeclared(statement.statements, rest, generates);
      if (child !== null) return child;
    }
    if (statement.type === "cycle")
      return findDeclared(statement.members.flatMap((member: IAutoMovieStagingCycle.IMember): readonly IAutoMovieStagingStatement[] => member.statements), rest, generates);
    if (statement.type !== "choice") return generates?.(statement, rest) ? statement : null;
    for (const group of statement.groups) {
      const found: IAutoMovieStagingStatement | null =
        group.id === rest[0] && rest.length > 1
          ? findDeclared(group.statements, rest.slice(1), generates)
          : findDeclared(group.statements, rest, generates);
      if (found !== null) return found;
    }
    return null;
  }
  return null;
}
