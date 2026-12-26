import * as path from "node:path";

import type { IWorkspacePackage } from "./IWorkspacePackage";
import { exportedSources } from "./exportedSources.ts";
import { workspacePackages } from "./workspacePackages.ts";

/**
 * List the source files that workspace packages export.
 *
 * What the package itself needs for its tools is among them. What another one
 * needs for its own tests is not, because nobody else can load it by name.
 *
 * @param root The folder of the package whose dependencies are followed. It
 * and every workspace package it reaches are listed.
 * @returns The absolute paths, without repeats.
 */
export function workspaceEntries(root: string): string[] {
  const entries: string[] = workspacePackages(root, "own").flatMap(
    ({ folder, manifest }: IWorkspacePackage): string[] =>
      [...exportedSources(manifest).values()].map((target: string): string =>
        path.join(folder, target),
      ),
  );
  return [...new Set(entries)];
}
