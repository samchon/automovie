import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Find the bodies whose root one of some statements states by itself: a path of a
 * frame on the root link, seen from outside the body, or a base with a root.
 */
export function findRootWays(
  staging: IAutoMovieResolvedStaging,
  statements: Iterable<number>,
): ReadonlySet<number> {
  const ways: Set<number> = new Set<number>();
  for (const number of statements) {
    const { statement, frames, bodies } = staging.statements[number]!;
    if (statement.type === "base" && statement.root !== undefined)
      ways.add(bodies[0]!);
    if (statement.type !== "path" || statement.course.type === "rate") continue;
    const [moved, seen] = frames;
    if (
      moved!.type === "fixed" &&
      moved!.link === 0 &&
      !("body" in seen! &&
      seen.body === moved!.body)
    )
      ways.add(moved!.body);
  }
  return ways;
}
