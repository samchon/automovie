import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { memberLists } from "./memberLists";

/** Every declared statement with those in its groups, its cycles and all groups of its choices, each once. */
export function listNodes(
  statements: readonly IAutoMovieStagingStatement[],
): readonly IAutoMovieStagingStatement[] {
  return statements.flatMap((
    node: IAutoMovieStagingStatement,
  ): readonly IAutoMovieStagingStatement[] => [node, ...listNodes(
    node.type === "group" ? node.statements
      : node.type === "cycle" ? node.members.flatMap(memberLists).flatMap((
        list,
      ): readonly IAutoMovieStagingStatement[] => list.statements)
        : node.type === "choice" ? node.groups.flatMap((
          group,
        ): readonly IAutoMovieStagingStatement[] => group.statements) : [],
  )]);
}
