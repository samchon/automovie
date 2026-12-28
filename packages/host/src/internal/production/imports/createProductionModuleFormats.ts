import { readFileSync } from "node:fs";
import { findPackageJSON, type ModuleFormat } from "node:module";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

import { parseJsonFile } from "../../file/parseJsonFile";

/**
 * Name the format Node gives each production source, for a resolver that
 * reported none.
 *
 * Node reads `.mjs`, `.cjs`, `.mts` and `.cts` by their extension, and `.js`
 * and `.ts` by the `type` of the nearest `package.json`. A scope whose `type`
 * is neither `module` nor `commonjs` leaves the format to the syntax detection
 * of Node's own load, as does any other extension.
 *
 * One loader takes one of these. It looks for the scope of a folder once and
 * reads each `package.json` once, as Node itself does for a process.
 *
 * @returns For a source's absolute path, the format, or undefined when only
 *   Node's load can tell it.
 * @see https://nodejs.org/api/packages.html#determining-module-system
 * @see https://nodejs.org/api/typescript.html#determining-module-system
 */
export function createProductionModuleFormats(): (
  file: string,
) => ModuleFormat | undefined {
  const folders: Map<string, string | undefined> = new Map();
  const manifests: Map<string, string | undefined> = new Map();
  function readScope(file: string): string | undefined {
    const folder: string = path.dirname(file);
    if (folders.has(folder)) return folders.get(folder);
    const manifest: string | undefined = findPackageJSON(pathToFileURL(file));
    if (manifest !== undefined && !manifests.has(manifest)) {
      const { type }: IPackageScope = parseJsonFile(
        readFileSync(manifest, "utf8"),
        manifest,
      ) as IPackageScope;
      manifests.set(manifest, type);
    }
    const type: string | undefined =
      manifest === undefined ? undefined : manifests.get(manifest);
    folders.set(folder, type);
    return type;
  }
  return (file: string): ModuleFormat | undefined => {
    const extension: string = path.extname(file);
    if (extension === ".mjs") return "module";
    if (extension === ".cjs") return "commonjs";
    if (extension === ".mts") return "module-typescript";
    if (extension === ".cts") return "commonjs-typescript";
    if (extension !== ".js" && extension !== ".ts") return undefined;
    const type: string | undefined = readScope(file);
    if (type !== "module" && type !== "commonjs") return undefined;
    return extension === ".ts" ? `${type}-typescript` : type;
  };
}

/** The `package.json` field that sets its scope's module system. */
interface IPackageScope {
  type?: string;
}
