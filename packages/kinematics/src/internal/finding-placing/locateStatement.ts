import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/**
 * Find where the author wrote a statement, as the steps from the staging to it.
 *
 * All passes of a cycle have one place, because they were written once.
 */
export function locateStatement(
  statements: readonly IAutoMovieStagingStatement[],
  address: IAutoMovieStagingAddress,
): readonly (string | number)[] {
  let lists: readonly IList[] = [{ at: ["statements"], statements }];
  let found: readonly (string | number)[] = [];
  for (const id of address.path) {
    const list: IList | undefined = lists.find((one) =>
      one.statements.some((statement) => statement.id === id),
    );
    if (list === undefined) return found;
    const index: number = list.statements.findIndex(
      (statement) => statement.id === id,
    );
    found = [...list.at, index];
    lists = insideOf(list.statements[index]!, found);
  }
  return found;
}

/** A list of statements with its place in the staging. */
interface IList {
  readonly at: readonly (string | number)[];
  readonly statements: readonly IAutoMovieStagingStatement[];
}

/** The lists that a statement holds. */
function insideOf(
  statement: IAutoMovieStagingStatement,
  at: readonly (string | number)[],
): readonly IList[] {
  if (statement.type === "group")
    return [{ at: [...at, "statements"], statements: statement.statements }];
  if (statement.type === "cycle")
    return statement.members.map((member, index) => ({
      at: [...at, "members", index, "statements"],
      statements: member.statements,
    }));
  if (statement.type === "choice")
    return statement.groups.map((group, index) => ({
      at: [...at, "groups", index, "statements"],
      statements: group.statements,
    }));
  return [];
}
