import * as fs from "node:fs";
import * as path from "node:path";

import type { ICliManifest } from "./ICliManifest";

/** Read the manifest of this package from its folder. */
export function readCliManifest(packageRoot: string): ICliManifest {
  return JSON.parse(
    fs.readFileSync(path.join(packageRoot, "package.json"), "utf8"),
  );
}
