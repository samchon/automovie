import type { IAutoMovieStagingStatement } from "@automovie/interface";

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
  generates?: (
    statement: IAutoMovieStagingStatement,
    rest: readonly string[],
  ) => boolean,
): (path: readonly string[]) => IAutoMovieStagingStatement | null {
  type Statement = IAutoMovieStagingStatement;
  type Lookup = (path: readonly string[], at: number) => Statement | null;
  // Each authored list is shared by all passes. Index a nested list only
  // when an occurrence actually asks for something within it.
  function index(lists: readonly (readonly Statement[])[]): Lookup {
    const named = new Map<string, Statement>();
    for (const list of lists)
      for (const one of list) {
        const { id } = one;
        if (!named.has(id)) named.set(id, one);
      }
    const children = new Map<Statement, Lookup>();
    return (path, at) => {
      const statement = named.get(path[at]!);
      if (!statement) return null;
      if (at + 1 === path.length) return statement;
      let below = children.get(statement);
      if (!below) {
        below = descend(statement);
        children.set(statement, below);
      }
      return below(path, at + 1);
    };
  }

  function descend(statement: Statement): Lookup {
    if (statement.type === "cycle")
      return index(statement.members.map((member) => member.statements));
    if (statement.type === "choice") {
      const groups = statement.groups.map(({ id, statements }) => ({
        id,
        find: index([statements]),
      }));
      return (path, at) => {
        for (const { id, find } of groups) {
          const found = find(
            path,
            id === path[at] && at + 1 < path.length ? at + 1 : at,
          );
          if (found) return found;
        }
        return null;
      };
    }
    const authored = statement.type === "group"
      ? index([statement.statements])
      : null;
    return (path, at) => authored?.(path, at) ??
      (generates?.(statement, path.slice(at)) ? statement : null);
  }

  const lookup = index([statements]);
  return (path) => lookup(path, 0);
}
