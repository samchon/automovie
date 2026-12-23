import { existsSync, realpathSync } from "node:fs";
import * as path from "node:path";

import { listPackageFolders } from "./listPackageFolders";

/**
 * The real folder of the package a name resolves to from a folder, or null.
 *
 * @param scope Where to look: Node's whole lookup, or only the folder's own
 *   ancestors.
 */
export function locateProductionPackage(
  from: string,
  name: string,
  scope: "process" | "production",
): string | null {
  for (const directory of listPackageFolders(from, scope)) {
    const folder: string = path.join(directory, ...name.split("/"));
    if (existsSync(path.join(folder, "package.json")))
      return realpathSync(folder);
  }
  return null;
}
