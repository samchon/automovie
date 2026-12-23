import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";

import { parseJsonFile } from "../../file/parseJsonFile";
import type { IProductionPackage } from "./IProductionPackage";
import { listPackageFolders } from "./listPackageFolders";
import { locateProductionPackage } from "./locateProductionPackage";

/**
 * List every package a production's program can load, whoever published it.
 *
 * Start with the dependencies its nearest `package.json` declares and follow
 * the declarations of each package from its real folder, which also follows
 * pnpm's transitive links. A development dependency counts only when it belongs
 * to this SDK, whose host draws and encodes; the others are tools of the
 * author's editor and checks.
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
  const found: Map<string, IProductionPackage> = new Map();
  function visit(from: string, names: readonly string[]): void {
    for (const name of names) {
      const folder: string | null = locateProductionPackage(from, name, scope);
      if (folder === null || found.has(folder)) continue;
      const pack: IProductionPackage = readPackage(folder);
      found.set(folder, pack);
      visit(folder, runtimeDependencies(pack.manifest));
    }
  }
  const owner: IProductionPackage | null = readOwner(root);
  const declared: string[] =
    owner === null
      ? []
      : [
          ...runtimeDependencies(owner.manifest),
          ...Object.keys(owner.manifest.devDependencies ?? {}).filter(isSdk),
        ];
  visit(root, [
    ...declared,
    ...(scope === "process" || !declared.some(isSdk)
      ? listPackageFolders(root, scope).flatMap(listSdk)
      : []),
  ]);
  return [...found.values()];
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
  return readPackage(folder);
}

function readPackage(folder: string): IProductionPackage {
  const file: string = path.join(folder, "package.json");
  const text: string = readFileSync(file, "utf8");
  return {
    folder,
    text,
    manifest: parseJsonFile(text, file) as IProductionPackage.IManifest,
  };
}

/** The packages a manifest needs when its program runs. */
function runtimeDependencies(manifest: IProductionPackage.IManifest): string[] {
  return [
    manifest.dependencies,
    manifest.optionalDependencies,
    manifest.peerDependencies,
  ].flatMap((names: Record<string, string> | undefined): string[] =>
    Object.keys(names ?? {}),
  );
}
