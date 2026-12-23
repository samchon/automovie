import * as path from "node:path";

import type { IWorkspacePackage } from "./IWorkspacePackage";
import { workspacePackages } from "./workspacePackages.ts";

/**
 * List the source files that workspace packages export.
 *
 * @param root The folder of the package whose dependencies are followed. It
 * and every workspace package it reaches are listed.
 * @returns The absolute paths, without repeats.
 */
export function workspaceEntries(root: string): string[] {
  const entries: string[] = workspacePackages(root).flatMap(
    ({ folder, manifest }: IWorkspacePackage): string[] =>
      Object.values(manifest.exports ?? { ".": manifest.main ?? "" })
        .filter((target: string): boolean => /\.[cm]?tsx?$/u.test(target))
        .map((target: string): string => path.join(folder, target)),
  );
  return [...new Set(entries)];
}
