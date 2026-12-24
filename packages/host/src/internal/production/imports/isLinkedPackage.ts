import * as path from "node:path";

import type { IProductionPackage } from "./IProductionPackage";

/** Whether a package is a source folder a link reaches, not an installed copy. */
export function isLinkedPackage(pack: IProductionPackage): boolean {
  return !pack.folder.split(path.sep).includes("node_modules");
}
