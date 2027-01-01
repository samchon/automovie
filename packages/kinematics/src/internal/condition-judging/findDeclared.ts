import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { listsOfPass } from "../staging-reading/listsOfPass";

/**
 * Follow the address of one occurrence to the declared statement, or `null` where one of
 * its ids is gone.
 *
 * The ids lead through groups, the members of cycles, and choices, whose groups have an
 * id of their own. A statement inside a group of a choice may be named with or without
 * the id of that group. The passes share one declaration, and what stands beside them has its own.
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
): (address: IAutoMovieStagingAddress) => IAutoMovieStagingStatement | null {
  type Statement = IAutoMovieStagingStatement;
  type Lookup = (
    address: IAutoMovieStagingAddress,
    at: number,
    cycles: number,
  ) => Statement | null;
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
    return (address, at, cycles) => {
      const statement = named.get(address.path[at]!);
      if (!statement) return null;
      if (at + 1 === address.path.length) return statement;
      let below = children.get(statement);
      if (!below) {
        below = descend(statement);
        children.set(statement, below);
      }
      return below(address, at + 1, cycles);
    };
  }

  function descend(statement: Statement): Lookup {
    if (statement.type === "cycle") {
      const fields = new Map<string, Lookup>();
      return (address, at, cycles) => {
        const pass = address.passes[cycles];
        const field = listsOfPass.fieldOf(pass);
        let find = fields.get(field);
        if (!find) {
          find = index(listsOfPass(statement, pass).lists);
          fields.set(field, find);
        }
        return find(address, at, cycles + 1);
      };
    }
    if (statement.type === "choice") {
      const groups = statement.groups.map(({ id, statements }) => ({
        id,
        find: index([statements]),
      }));
      return (address, at, cycles) => {
        const { path } = address;
        for (const { id, find } of groups) {
          const found = find(
            address,
            id === path[at] && at + 1 < path.length ? at + 1 : at,
            cycles,
          );
          if (found) return found;
        }
        return null;
      };
    }
    const authored = statement.type === "group"
      ? index([statement.statements])
      : null;
    return (address, at, cycles) => authored?.(address, at, cycles) ??
      (generates?.(statement, address.path.slice(at)) ? statement : null);
  }

  const lookup = index([statements]);
  return (address) => lookup(address, 0, 0);
}
