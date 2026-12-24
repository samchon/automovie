import { findPackageJSON } from "node:module";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * The folder of this package, found from the manifest that governs this module.
 *
 * Node documents `findPackageJSON` as still in development, so every reader in
 * this package goes through this one constant.
 */
export const PACKAGE_ROOT: string = path.dirname(
  findPackageJSON(pathToFileURL(__filename))!,
);
