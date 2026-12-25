import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/** The cycle that the author wrote at an address, or `null` when something else stands there. */
export function declaredCycle(
  statements: readonly IAutoMovieStagingStatement[],
  { path }: IAutoMovieStagingAddress,
): IAutoMovieStagingCycle | null {
  let inside: readonly IAutoMovieStagingStatement[] = statements;
  let found: IAutoMovieStagingStatement | undefined;
  for (const id of path) {
    found = inside.find((one) => one.id === id);
    if (found === undefined) return null;
    if (found.type === "group") inside = found.statements;
    else if (found.type === "cycle")
      inside = found.members.flatMap((member) => member.statements);
    else inside =
      found.type === "choice" ? found.groups.flatMap((group) => group.statements) : [];
  }
  return found?.type === "cycle" ? found : null;
}
