import type { OnResolveArgs, OnResolveResult, Plugin, PluginBuild } from "esbuild";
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
export function installedPackages(root: string): Plugin {
  return {
    name: "automovie:installed-packages",
    setup(build: PluginBuild): void {
      const filter: RegExp | null = installedSpecifiers(root);
      if (filter === null) return;
      const nested: symbol = Symbol("nested");
      const resolved: Map<string, Promise<OnResolveResult>> = new Map();
      const folders: Map<string, string> = new Map();
      build.onResolve(
        { filter },
        (
          args: OnResolveArgs,
        ): Promise<OnResolveResult> | undefined => {
          // The resolution below reaches this callback again; let it through.
          if (args.pluginData === nested) return undefined;
          const key: string = [args.kind, packageFolder(args.resolveDir, folders), args.path].join("\0");
          let result: Promise<OnResolveResult> | undefined = resolved.get(key);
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
