import * as fs from "node:fs";
import * as path from "node:path";

import { readPackageName } from "./readPackageName";

/**
 * Read the package names of a workspace's members.
 *
 * @param root The absolute workspace root, itself a member.
 * @param patterns The `packages` list of `pnpm-workspace.yaml`.
 * @param except The member to leave out, as a path from the root with forward
 *   slashes.
 */
export function readMemberNames(
  root: string,
  patterns: readonly string[],
  except: string,
): ReadonlySet<string> {
  const folders: string[] = fs
    .globSync(
      patterns
        .filter((pattern: string): boolean => !pattern.startsWith("!"))
        .map((pattern: string): string =>
          path.posix.join(pattern, "package.json"),
        ),
      {
        cwd: root,
        exclude: [
          "**/node_modules/**",
          ...patterns
            .filter((pattern: string): boolean => pattern.startsWith("!"))
            .map((pattern: string): string => pattern.slice(1)),
        ],
      },
    )
    .map((file: string): string =>
      path.dirname(file).split(path.sep).join("/"),
    )
    .filter((folder: string): boolean => folder !== except);
  // Patterns may match one folder again. Linked folders keep their own paths.
  return new Set(
    [...new Set([".", ...folders])]
      .map((folder: string): string | null =>
        readPackageName(path.join(root, folder)),
      )
      .filter((name: string | null): name is string => name !== null),
  );
}
