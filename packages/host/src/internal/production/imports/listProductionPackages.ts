import { existsSync, readdirSync } from "node:fs";
import * as path from "node:path";

import type { IProductionPackage } from "./IProductionPackage";
import { createPackageLocator } from "./createPackageLocator";
import { followProductionPackages } from "./followProductionPackages";
import { listPackageFolders } from "./listPackageFolders";
import { listRuntimeDependencies } from "./listRuntimeDependencies";
import { readProductionPackage } from "./readProductionPackage";

/**
 * List every package a production's program can load, whoever published it.
 *
 * Start with the dependencies its nearest `package.json` declares and follow
 * the declarations of each package. A development dependency counts only when it
 * belongs to this SDK, whose host draws and encodes; the others are tools of
 * the author's editor and checks.
 *
 * The `process` scope adds the SDK packages Node's lookup finds undeclared, for
 * a draw that loads them from an enclosing workspace. The `production` scope
 * does so only for a production that declares none of them.
 *
 * @returns Each resolved folder once, in the order first reached.
 */
export function listProductionPackages(
  root: string,
  scope: "process" | "production" = "process",
): IProductionPackage[] {
  const owner: IProductionPackage | null = readOwner(root);
  const declared: string[] =
    owner === null
      ? []
      : [
          ...listRuntimeDependencies(owner.manifest),
          ...Object.keys(owner.manifest.devDependencies ?? {}).filter(isSdk),
        ];
  const names: string[] = [
    ...declared,
    ...(scope === "process" || !declared.some(isSdk)
      ? listPackageFolders(root, scope).flatMap(listSdk)
      : []),
  ];
  return followProductionPackages(
    [{ from: root, names }],
    createPackageLocator(scope),
  );
}

/** The scope this SDK is published under. */
const SDK: string = "@automovie";

function isSdk(name: string): boolean {
  return name.startsWith(`${SDK}/`);
}

/** The SDK packages one `node_modules` folder holds. */
function listSdk(directory: string): string[] {
  const folder: string = path.join(directory, SDK);
  return existsSync(folder)
    ? readdirSync(folder).map((entry: string): string => `${SDK}/${entry}`)
    : [];
}

/** The nearest package that contains a folder. */
function readOwner(root: string): IProductionPackage | null {
  let folder: string = path.resolve(root);
  while (!existsSync(path.join(folder, "package.json"))) {
    const parent: string = path.dirname(folder);
    if (parent === folder) return null;
    folder = parent;
  }
  return readProductionPackage(folder);
}
