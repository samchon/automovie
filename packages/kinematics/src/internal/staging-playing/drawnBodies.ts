import type {
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { memberLists } from "../staging-reading/memberLists";

/** Body ids whose scene can affect a gap, or null when no body can be ruled out. */
export function drawnBodies(
  staging: IAutoMovieStaging,
): ReadonlySet<string> | null {
  if (staging.clearance !== null) return null;
  const bodies = new Set<string>();
  let carries = false;
  let follows = false;
  function all(statements: readonly IAutoMovieStagingStatement[]): boolean {
    for (const statement of statements) {
      if (statement.type === "relation") carries = true;
      if (statement.type === "meeting" && statement.law.type === "clear") {
        for (const side of [statement.a, statement.b]) {
          // An omitted list names the complement of the other side.
          if (!side.bodies.length) return true;
          for (const id of side.bodies) bodies.add(id);
          if (side.carried !== false) follows = true;
        }
      } else if (statement.type === "group" && all(statement.statements))
        return true;
      else if (
        statement.type === "choice" &&
        statement.groups.some((one) => all(one.statements))
      )
        return true;
      else if (
        statement.type === "cycle" &&
        statement.members.flatMap(memberLists).some((one) => all(one.statements))
      )
        return true;
    }
    return false;
  }
  return all(staging.statements) || (carries && follows) ? null : bodies;
}
