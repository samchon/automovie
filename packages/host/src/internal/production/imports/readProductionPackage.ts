import { readFileSync } from "node:fs";
import * as path from "node:path";

import { parseJsonFile } from "../../file/parseJsonFile";
import type { IProductionPackage } from "./IProductionPackage";

/** Read the package whose `package.json` a folder holds. */
export function readProductionPackage(folder: string): IProductionPackage {
  const file: string = path.join(folder, "package.json");
  const text: string = readFileSync(file, "utf8");
  return {
    folder,
    text,
    manifest: parseJsonFile(text, file) as IProductionPackage.IManifest,
  };
}
