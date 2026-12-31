import type { IAutoMovieStagingStatement } from "@automovie/interface";

import type { IReading } from "./IReading";
import { memberLists } from "./memberLists";

/** Every declared statement with those in its groups, its cycles and all groups of its choices, each once. */
export function listNodes(
  statements: readonly IAutoMovieStagingStatement[],
  debit?: IReading["debit"],
): readonly IAutoMovieStagingStatement[] {
  if (statements.length) debit?.("operations", statements.length);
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
    debit,
  )]);
}
