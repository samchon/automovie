import type {
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/** Every declared statement with those in its groups, its cycles and all groups of its choices, each once. */
export function listNodes(
  statements: readonly IAutoMovieStagingStatement[],
): readonly IAutoMovieStagingStatement[] {
  return statements.flatMap((
    node: IAutoMovieStagingStatement,
  ): readonly IAutoMovieStagingStatement[] => [node, ...listNodes(
    node.type === "group" ? node.statements
      : node.type === "cycle" ? node.members.flatMap((
        member: IAutoMovieStagingCycle.IMember,
      ): readonly IAutoMovieStagingStatement[] => member.statements)
        : node.type === "choice" ? node.groups.flatMap((
          group,
        ): readonly IAutoMovieStagingStatement[] => group.statements) : [],
  )]);
}
