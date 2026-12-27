import * as path from "node:path";
import { pathToFileURL } from "node:url";

import type { EsbuildPluginBuild } from "./EsbuildPluginBuild";
import type { EsbuildResolveArgs } from "./EsbuildResolveArgs";
import type { EsbuildResolveResult } from "./EsbuildResolveResult";

/** Resolve one import as its source would. */
export async function resolveImport(
  build: EsbuildPluginBuild,
  args: EsbuildResolveArgs,
  nested: symbol,
): Promise<EsbuildResolveResult> {
  const found: Awaited<ReturnType<EsbuildPluginBuild["resolve"]>> = await build.resolve(
    args.path,
    {
      kind: args.kind,
      importer: args.importer,
      resolveDir: args.resolveDir,
      pluginData: nested,
    },
  );
  if (found.errors.length !== 0) return { errors: found.errors };
  if (found.external || !found.path.split(path.sep).includes("node_modules"))
    return { path: found.path, external: found.external };
  // `require` takes no address, and the bundle requires from the source's folder.
  if (args.kind === "require-call" || args.kind === "require-resolve")
    return { path: args.path, external: true };
  // Node evaluates an import whatever its package's `sideEffects` says, so the
  // hint is left out: a TensorFlow backend registers itself by being imported.
  return {
    path: pathToFileURL(found.path).href,
    external: true,
    sideEffects: true,
  };
}
