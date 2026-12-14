import { createRequire } from "node:module";
import * as path from "node:path";

import { loadProductionDependency } from "../production/imports/loadProductionDependency";

/**
 * Resolve `esbuild` from the production root, falling back to the `esbuild`
 * installed beside the production's own `vite`.
 *
 * Productions served through Vite already depend on `vite`, which carries
 * `esbuild` even under strict package managers where the production omits a
 * direct `esbuild` entry. A root with neither `esbuild` nor `vite` throws so
 * callers treat Node-side preparation as a clean capability refusal.
 */
export function loadProductionEsbuild(root: string): typeof import("esbuild") {
  try {
    return loadProductionDependency<typeof import("esbuild")>(root, "esbuild");
  } catch (directError) {
    const fromRoot: NodeJS.Require = createRequire(
      path.join(root, "package.json"),
    );
    let vitePackage: string;
    try {
      vitePackage = fromRoot.resolve("vite/package.json");
    } catch {
      throw directError;
    }
    const fromVite: NodeJS.Require = createRequire(vitePackage);
    try {
      return fromVite("esbuild") as typeof import("esbuild");
    } catch {
      throw directError;
    }
  }
}
