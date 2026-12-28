import { existsSync, realpathSync } from "node:fs";
import * as path from "node:path";

import { listPackageFolders } from "./listPackageFolders";

/**
 * Find packages by name for one reading of a package tree.
 *
 * The folders that a package searches are listed once for all its names, and no
 * folder is looked at twice, however many packages ask for the same one. Whoever
 * reads the tree again takes a new locator, which sees what was installed since.
 *
 * @param scope Where to look: Node's whole lookup, or only a folder's own
 *   ancestors.
 * @returns For a folder, the real folder of each package that a name resolves to
 *   from there, or null.
 */
export function createPackageLocator(
  scope: "process" | "production",
): (from: string) => (name: string) => string | null {
  const looked: Map<string, string | null> = new Map();
  function look(folder: string): string | null {
    let found: string | null | undefined = looked.get(folder);
    if (found === undefined) {
      found = existsSync(path.join(folder, "package.json"))
        ? realpathSync(folder)
        : null;
      looked.set(folder, found);
    }
    return found;
  }
  return (from: string): ((name: string) => string | null) => {
    const directories: readonly string[] = listPackageFolders(from, scope);
    return (name: string): string | null => {
      for (const directory of directories) {
        const found: string | null = look(
          path.join(directory, ...name.split("/")),
        );
        if (found !== null) return found;
      }
      return null;
    };
  };
}
