import type { IAutoMovieStagingStatement } from "@automovie/interface";

/** A statement and how many cycles stand around it. */
export interface IFoundStatement {
  readonly statement: IAutoMovieStagingStatement;

  /** The passes that an address of the statement has. */
  readonly cycles: number;
}

/**
 * Find a statement by its ids from outside to inside.
 *
 * @returns `null` for a statement that no author wrote, such as a bond that a law made where
 *   two bodies touched.
 */
export function findStatement(
  statements: readonly IAutoMovieStagingStatement[],
  path: readonly string[],
): IFoundStatement | null {
  let inside: readonly IAutoMovieStagingStatement[] = statements;
  let cycles: number = 0;
  let found: IFoundStatement | null = null;
  for (const id of path) {
    if (found?.statement.type === "cycle") ++cycles;
    const statement: IAutoMovieStagingStatement | undefined = inside.find((one) => one.id === id);
    if (statement === undefined) return null;
    found = { statement, cycles };
    inside = membersOf(statement);
  }
  return found;
}

function membersOf(
  statement: IAutoMovieStagingStatement,
): readonly IAutoMovieStagingStatement[] {
  switch (statement.type) {
    case "group":
      return statement.statements;
    case "cycle":
      return statement.members.flatMap((member) => member.statements);
    case "choice":
      return statement.groups.flatMap((group) => group.statements);
    default:
      return [];
  }
}
