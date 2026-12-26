import * as path from "node:path";

import type { IWorkspacePackage } from "../internal/bundle/IWorkspacePackage";
import { exportedSources } from "../internal/bundle/exportedSources.ts";
import { workspacePackages } from "../internal/bundle/workspacePackages.ts";
import type { IWorkspaceModule } from "./IWorkspaceModule";

/**
 * List every name that a package and the workspace packages it needs when it
 * runs publish.
 *
 * What only tests and tools need is not followed. A package with no source of
 * its own to import, such as a site, publishes nothing and is not listed.
 *
 * @param root The folder of the package whose dependencies are followed.
 * @returns The names, sorted.
 */
export function workspaceModules(root: string): IWorkspaceModule[] {
  return workspacePackages(root, "none")
    .flatMap(({ folder, manifest }: IWorkspacePackage): IWorkspaceModule[] =>
      [...exportedSources(manifest)].map((
        [at, source]: [string, string],
      ): IWorkspaceModule => ({
        specifier: `${manifest.name}${at.slice(1)}`,
        name: manifest.name,
        folder,
        source: path.join(folder, source),
      })))
    .sort((a: IWorkspaceModule, b: IWorkspaceModule): number => (a.specifier < b.specifier ? -1 : 1));
}
