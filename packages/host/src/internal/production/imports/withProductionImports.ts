import { realpathSync } from "node:fs";
import {
  registerHooks,
  type LoadFnOutput,
  type LoadHookContext,
  type LoadHookSync,
  type ModuleHooks,
  type ResolveFnOutput,
  type ResolveHookContext,
  type ResolveHookSync,
} from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

import { awaitProductionLoad } from "./awaitProductionLoad";
import { loadProductionJsx } from "./loadProductionJsx";
import { resolveProductionImport } from "./resolveProductionImport";

/** Keep project-local resolution active while executing a source producer. */
export async function withProductionImports<T>(
  root: string,
  load: () => Promise<T>,
  imports?: ReadonlyMap<string, ReadonlyMap<string, string>>,
  signal?: AbortSignal,
): Promise<T> {
  signal?.throwIfAborted();
  // Node reports each importing file by its real path, so compare it with the
  // production's real path rather than a link, a short name or another alias.
  const directory: string = realpathSync.native(root);
  const hooks: ModuleHooks = registerHooks({
    resolve: (
      specifier: string,
      context: ResolveHookContext,
      next: Parameters<ResolveHookSync>[2],
    ): ResolveFnOutput => {
      if (context.parentURL?.startsWith("file:") !== true)
        return next(specifier, context);
      const parent: string = fileURLToPath(context.parentURL);
      const admitted: string | undefined = imports?.get(parent)?.get(specifier);
      return admitted === undefined
        ? resolveProductionImport(directory, parent, specifier, context, next)
        : next(
            context.conditions.includes("require")
              ? admitted
              : pathToFileURL(admitted).href,
            context,
          );
    },
    load: (
      url: string,
      context: LoadHookContext,
      next: Parameters<LoadHookSync>[2],
    ): LoadFnOutput =>
      (url.startsWith("file:")
        ? loadProductionJsx(directory, fileURLToPath(url))
        : undefined) ?? next(url, context),
  });
  try {
    return await (signal ? awaitProductionLoad(signal, load) : load());
  } finally {
    hooks.deregister();
  }
}
