import * as path from "node:path";

import type { ICliManifest } from "./ICliManifest";

/**
 * Read the package version at runtime from outside `rootDir`.
 *
 * The manifest sits two levels above the command's directory, `lib/<topic>`
 * once built and `src/<topic>` from source.
 */
export function readCliPackageVersion(commandDirectory: string): string {
  const manifest: ICliManifest = require(
    path.join(commandDirectory, "..", "..", "package.json"),
  );
  return manifest.version;
}
