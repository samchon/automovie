import * as fs from "node:fs";
import * as path from "node:path";

import type { IWorkspaceManifest } from "./IWorkspaceManifest";
import type { IWorkspacePackage } from "./IWorkspacePackage";

/**
 * List a package and every workspace package it reaches.
 *
 * A dependency whose link leads outside `node_modules` belongs to the
 * workspace. A declared package that is not installed is passed over.
 *
 * @param root The folder of the package whose dependencies are followed.
 */
export function workspacePackages(root: string): IWorkspacePackage[] {
  const found: Map<string, IWorkspacePackage> = new Map();
  function visit(folder: string): void {
    if (found.has(folder)) return;
    const manifest: IWorkspaceManifest = JSON.parse(
      fs.readFileSync(path.join(folder, "package.json"), "utf8"),
    );
    const installed: string[] = [];
    found.set(folder, { folder, manifest, installed });
    for (const name of Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })) {
      const link: string = path.join(folder, "node_modules", name);
      if (!fs.existsSync(link)) continue;
      const real: string = fs.realpathSync(link);
      if (real.split(path.sep).includes("node_modules")) installed.push(name);
      else visit(real);
    }
  }
  visit(fs.realpathSync(root));
  return [...found.values()];
}
