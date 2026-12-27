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
  return findDeclaration(statements, address).at;
}

/** Consume a choice's group name before looking inside that group. Passes share one declaration. */
export function findDeclaration(
  statements: readonly IAutoMovieStagingStatement[],
  { path }: IAutoMovieStagingAddress,
): { readonly at: readonly (string | number)[]; readonly node?: IAutoMovieStagingStatement } {
  const at: (string | number)[] = [];
  let lists: readonly (readonly IAutoMovieStagingStatement[])[] = [statements];
  let node: IAutoMovieStagingStatement | undefined;
  for (let i: number = 0; i < path.length; ++i) {
    let item: number = -1;
    let member: number = 0;
    for (; member < lists.length; ++member) {
      item = lists[member]!.findIndex((one) => one.id === path[i]);
      if (item >= 0) break;
    }
    if (item < 0) return { at };
    if (node?.type === "cycle") at.push("members", member);
    at.push("statements", item);
    node = lists[member]![item]!;
    if (i + 1 === path.length) return { node, at };
    if (node.type === "group") lists = [node.statements];
    else if (node.type === "cycle") lists = node.members.map((one) => one.statements);
    else if (node.type === "choice") {
      ++i;
      const group: number = node.groups.findIndex((one) => one.id === path[i]);
      if (group === -1) return { at };
      at.push("groups", group);
      lists = [node.groups[group]!.statements];
    } else return { at };
  }
  return { at };
}
