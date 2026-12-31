import type {
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { frameBodyIds } from "../staging-reading/frameBodyIds";
import { memberLists } from "../staging-reading/memberLists";

/** Body ids whose scene can affect a gap, or null when no body can be ruled out. */
export function drawnBodies(
  staging: IAutoMovieStaging,
): ReadonlySet<string> | null {
  if (staging.clearance !== null) return null;
  const bodies: Set<string> = new Set();
  const follows: Set<string> = new Set();
  const relations: Extract<IAutoMovieStagingStatement, { type: "relation" }>[] = [];
  const neighbors: Map<string, Set<string>> = new Map();
  function connect(from: string, to: string): void {
    let next: Set<string> | undefined = neighbors.get(from);
    if (next === undefined) neighbors.set(from, next = new Set());
    next.add(to);
  }
  function all(statements: readonly IAutoMovieStagingStatement[]): boolean {
    for (const statement of statements) {
      if (statement.type === "relation") relations.push(statement);
      if (statement.type === "meeting" && statement.law.type === "clear") {
        for (const side of [statement.a, statement.b]) {
          // An omitted list names the complement of the other side.
          if (!side.bodies.length) return true;
          for (const id of side.bodies) {
            bodies.add(id);
            if (side.carried !== false) follows.add(id);
          }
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
  if (all(staging.statements)) return null;
  if (!follows.size) return bodies;
  // Leadership can reverse during a relation. A star covers both
  // directions, including all contributors to a derived frame.
  for (const { a, b } of relations) {
    const ids = [...frameBodyIds(a), ...frameBodyIds(b)];
    for (let i: number = 1; i < ids.length; ++i) {
      connect(ids[0]!, ids[i]!);
      connect(ids[i]!, ids[0]!);
    }
  }
  // The union of choices bounds every active carrier chain. Only
  // sides that include carried bodies seed the traversal.
  for (const id of follows) {
    bodies.add(id);
    for (const other of neighbors.get(id) ?? []) follows.add(other);
  }
  return bodies;
}
