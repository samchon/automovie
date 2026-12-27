import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

import type { IArchetypeSources } from "./IArchetypeSources";

/** Migration inventory audit files that must not count as catalog callers. */
const AUDIT_FILES: ReadonlySet<string> = new Set([
  "packages/archetypes/src/executable/cases/IArchetypeMigrationFixture.ts",
  "packages/archetypes/src/executable/cases/archetypeMigrationFixtures.ts",
  "packages/archetypes/src/executable/cases/internal/catalogCoverage.test.ts",
]);

/**
 * Reads this package's own files.
 *
 * @param folders Folders, from the repository root, whose files may call the
 *   package. None leaves the readers of each call unlisted.
 */
export function readArchetypeSources(
  folders: readonly string[],
): IArchetypeSources {
  const own: string = resolve(__dirname, "../../../..");
  const repository: string = resolve(own, "../..");
  const texts: Map<string, string | undefined> = new Map();
  return {
    read: (path: string): string | undefined => {
      if (!texts.has(path)) {
        const file: string = join(own, path);
        texts.set(
          path,
          existsSync(file) ? readFileSync(file, "utf8") : undefined,
        );
      }
      return texts.get(path);
    },
    readers: new Map(
      folders.flatMap((folder: string): [string, string][] => {
        const root: string = join(repository, folder);
        if (!existsSync(root)) return [];
        return readdirSync(root, {
          recursive: true,
          encoding: "utf8",
        })
          .map((file: string): string => `${folder}/${file.replaceAll("\\", "/")}`)
          .filter((path: string): boolean => /\.(ts|tsx|mts|md|mdx)$/.test(path))
          .filter((path: string): boolean => !AUDIT_FILES.has(path))
          // A declaration that names another one is no call of it.
          .filter(
            (path: string): boolean =>
              !path.startsWith("packages/archetypes/src/") ||
              path.startsWith("packages/archetypes/src/executable/") ||
              path.endsWith(".test.ts"),
          )
          .map((path: string): [string, string] => [
            path,
            readFileSync(join(repository, path), "utf8"),
          ]);
      }),
    ),
  };
}
