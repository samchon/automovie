import * as path from "node:path";

import type { ISdkManifest } from "../surface/ISdkManifest";
import type { IWorkspacePackage } from "./IWorkspacePackage";

/**
 * Index the published modules once for a browser bundle.
 *
 * With no custom conditions, esbuild enables browser and module alongside
 * the kind of request. The first matching condition wins, even for default.
 */
export function prepareBrowserResolver(
  packages: readonly IWorkspacePackage[],
): (specifier: string, kind: "import" | "require") => string {
  const modules: Map<string, [string, Target]> = new Map();
  for (const { folder, manifest } of packages) {
    if (!manifest.publishConfig) continue;
    for (const [key, target] of Object.entries(manifest.publishConfig.exports))
      modules.set(manifest.name + key.slice(1), [folder, target]);
  }

  return (specifier: string, kind: "import" | "require"): string => {
    const entry: [string, Target] | undefined = modules.get(specifier);
    if (!entry) throw new Error(`No published export for ${specifier}`);
    const [folder, target] = entry;
    const file: string | undefined = typeof target === "string"
      ? target
      : Object.entries(target).find((
        [condition]: [string, string | undefined],
      ): boolean =>
        condition === kind || condition === "browser" || condition === "module" ||
        condition === "default")?.[1];
    if (!file?.startsWith("./lib/") || !/\.[cm]?js$/u.test(file) ||
      file.includes("\\") || file.split("/").includes(".."))
      throw new Error(`No published browser module for ${kind} of ${specifier}`);
    return path.join(folder, file);
  };
}

type Target = ISdkManifest["publishConfig"]["exports"][string];
