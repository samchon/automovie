import type { EsbuildPlugin } from "./EsbuildPlugin";
import type { EsbuildPluginBuild } from "./EsbuildPluginBuild";
import type { EsbuildResolveArgs } from "./EsbuildResolveArgs";
import type { EsbuildResolveResult } from "./EsbuildResolveResult";
import { installedSpecifiers } from "./installedSpecifiers.ts";
import { packageFolder } from "./packageFolder.ts";
import { resolveImport } from "./resolveImport.ts";

/**
 * Leave installed packages to Node.
 *
 * An installed package resolves from the source that imports it and stays an
 * import of that file. Node then loads one instance of it for the bundle and
 * for every other installed package, so an addon installs into the same
 * `three`, and a package installed only beside a linked workspace package still
 * loads. A workspace package resolves outside `node_modules` and is bundled.
 *
 * @param root The tested package's folder.
 */
export function installedPackages(root: string): EsbuildPlugin {
  return {
    name: "automovie:installed-packages",
    setup(build: EsbuildPluginBuild): void {
      const filter: RegExp | null = installedSpecifiers(root);
      if (filter === null) return;
      const nested: symbol = Symbol("nested");
      const resolved: Map<string, Promise<EsbuildResolveResult>> = new Map();
      const folders: Map<string, string> = new Map();
      build.onResolve(
        { filter },
        (
          args: EsbuildResolveArgs,
        ): Promise<EsbuildResolveResult> | undefined => {
          // The resolution below reaches this callback again; let it through.
          if (args.pluginData === nested) return undefined;
          const key: string = [args.kind, packageFolder(args.resolveDir, folders), args.path].join("\0");
          let result: Promise<EsbuildResolveResult> | undefined = resolved.get(key);
          if (result === undefined) {
            result = resolveImport(build, args, nested);
            resolved.set(key, result);
          }
          return result;
        },
      );
    },
  };
}
