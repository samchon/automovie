import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { listsOfPass } from "../staging-reading/listsOfPass";

/**
 * Consume a choice's group name before looking inside that group. Passes share one declaration, and
 * what stands beside them has one of its own.
 */
export function findDeclaration(
  statements: readonly IAutoMovieStagingStatement[],
  { path, passes }: IAutoMovieStagingAddress,
): { readonly at: readonly (string | number)[]; readonly node?: IAutoMovieStagingStatement } {
  const at: (string | number)[] = [];
  let lists: readonly (readonly IAutoMovieStagingStatement[])[] = [statements];
  let field: ReturnType<typeof listsOfPass>["field"] = "statements";
  let node: IAutoMovieStagingStatement | undefined;
  let cycles: number = 0;
  for (let i: number = 0; i < path.length; ++i) {
    let item: number = -1;
    let member: number = 0;
    for (; member < lists.length; ++member) {
      item = lists[member]!.findIndex((one) => one.id === path[i]);
      if (item >= 0) break;
    }
    if (item < 0) return { at };
    if (node?.type === "cycle") at.push("members", member);
    at.push(field, item);
    field = "statements";
    node = lists[member]![item]!;
    if (i + 1 === path.length) return { node, at };
    if (node.type === "group") lists = [node.statements];
    else if (node.type === "cycle")
      ({ field, lists } = listsOfPass(node, passes[cycles++]));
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
