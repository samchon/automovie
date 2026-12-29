import type * as Esbuild from "esbuild";
import { stat } from "node:fs/promises";
import * as path from "node:path";

import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import type { IPageArchiveBuildFailure } from "./IPageArchiveBuildFailure";
import { loadProductionEsbuild } from "./loadProductionEsbuild";

/**
 * Resolve `esbuild` and the matching package build root for `entryFile`
 * without ever walking above `resolvedRoot`.
 *
 * When a subject inside a workspace member is served from the workspace root,
 * the owning package declares `vite` or `esbuild` while the workspace root
 * may declare neither. Checking package
 * directories from `path.dirname(entryFile)` up to `resolvedRoot` resolves
 * the owning package's `esbuild` and sets it as `absWorkingDir` while keeping
 * resolution strictly confined to `resolvedRoot`.
 */
export async function resolvePrepareEsbuild(
  resolvedRoot: string,
  entryFile: string,
): Promise<
  | {
      readonly success: true;
      readonly esbuild: typeof Esbuild;
      readonly buildRoot: string;
    }
  | IPageArchiveBuildFailure
> {
  let firstError: unknown;
  let dir: string = path.dirname(path.resolve(resolvedRoot, entryFile));
  if (!isProductionCheckPathWithin(resolvedRoot, dir)) dir = resolvedRoot;
  for (;;) {
    if (
      dir === resolvedRoot ||
      (await stat(path.join(dir, "package.json")).catch(() => null))?.isFile()
    ) {
      try {
        const esbuild: typeof Esbuild = loadProductionEsbuild(dir);
        return { success: true, esbuild, buildRoot: dir };
      } catch (error) {
        firstError ??= error;
      }
    }
    if (dir === resolvedRoot) break;
    const parent: string = path.dirname(dir);
    dir = parent === dir ? resolvedRoot : parent;
  }
  return {
    success: false,
    type: "build",
    message: firstError instanceof Error
      ? firstError.message
      : String(firstError),
  };
}
