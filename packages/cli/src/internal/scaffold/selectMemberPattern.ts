import * as path from "node:path";

/**
 * Select the pattern a workspace must gain to hold a member, or null when one
 * already covers it.
 *
 * @param patterns The `packages` list of `pnpm-workspace.yaml`.
 * @param member The member's path from the root, with forward slashes.
 * @throws When the list excludes the member, or the path needs characters that
 *   a pattern reads as its own.
 * @reference npm CLI 11.0.0, `lib/commands/init.js`, `setWorkspace`: a new
 *   workspace folder is added to the globs unless one already covers it.
 */
export function selectMemberPattern(
  patterns: readonly string[],
  member: string,
): string | null {
  const excluded: string | undefined = patterns.find(
    (pattern: string): boolean =>
      pattern.startsWith("!") && covers(pattern.slice(1), member),
  );
  if (excluded !== undefined)
    throw new Error(
      `pnpm-workspace.yaml excludes ${member} with ${JSON.stringify(excluded)}; choose another folder or change that entry.`,
    );
  if (
    patterns.some(
      (pattern: string): boolean =>
        !pattern.startsWith("!") && covers(pattern, member),
    )
  )
    return null;
  if (/[*?[\]{}()!+@]/u.test(member))
    throw new Error(
      `pnpm-workspace.yaml has no entry covering ${member}, and that path cannot be written as one; choose another folder or add a pattern that covers it.`,
    );
  return member;
}

/** Whether a pattern matches a member's folder. */
function covers(pattern: string, member: string): boolean {
  return path.posix.matchesGlob(member, path.posix.join(pattern, "."));
}
