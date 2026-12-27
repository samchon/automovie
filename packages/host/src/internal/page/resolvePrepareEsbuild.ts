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
 * When a subject inside a monorepo package (such as `packages/human`) is
 * served from the monorepo root, the owning package declares `vite` or
 * `esbuild` while the monorepo root may declare neither. Checking package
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
  const candidates: string[] = [];
  let dir: string = path.dirname(path.resolve(resolvedRoot, entryFile));
  while (isProductionCheckPathWithin(resolvedRoot, dir)) {
    const pkgInfo = await stat(path.join(dir, "package.json")).catch(
      (): null => null,
    );
    if (pkgInfo !== null && pkgInfo.isFile()) candidates.push(dir);
    if (dir === resolvedRoot) break;
    const parent: string = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  if (!candidates.includes(resolvedRoot)) candidates.push(resolvedRoot);

  let firstError: unknown;
  for (const candidateRoot of candidates) {
    try {
      const esbuild: typeof Esbuild = loadProductionEsbuild(candidateRoot);
      return { success: true, esbuild, buildRoot: candidateRoot };
    } catch (error) {
      firstError ??= error;
    }
  }
  return {
    success: false,
    type: "build",
    message: firstError instanceof Error
      ? firstError.message
      : String(firstError),
  };
}
