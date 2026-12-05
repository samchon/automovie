import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

import { resolveProductionImport } from "./resolveProductionImport";

/** Keep project-local resolution active while executing a source producer. */
export async function withProductionImports<T>(
  root: string,
  load: () => Promise<T>,
  imports?: ReadonlyMap<string, ReadonlyMap<string, string>>,
): Promise<T> {
  const hooks: ReturnType<typeof registerHooks> = registerHooks({
    resolve: (specifier, context, next) => {
      if (context.parentURL?.startsWith("file:") !== true)
        return next(specifier, context);
      const parent: string = fileURLToPath(context.parentURL);
      const admitted: string | undefined = imports?.get(parent)?.get(specifier);
      return admitted === undefined
        ? resolveProductionImport(root, parent, specifier, context, next)
        : next(
            context.conditions.includes("require")
              ? admitted
              : pathToFileURL(admitted).href,
            context,
          );
    },
  });
  try {
    return await load();
  } finally {
    hooks.deregister();
  }
}
