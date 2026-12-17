import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

import type { EsbuildPlugin } from "./EsbuildPlugin";
import type { EsbuildPluginBuild } from "./EsbuildPluginBuild";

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
      const nested: symbol = Symbol("nested");
      const resolved: Map<string, Promise<ResolveResult>> = new Map();
      const folders: Map<string, string> = new Map();
      build.onResolve(
        { filter: specifiers(root) },
        (args: ResolveArgs): Promise<ResolveResult> | undefined => {
          // The resolution below reaches this callback again; let it through.
          if (args.pluginData === nested) return undefined;
          const key: string = [args.kind, packageFolder(args.resolveDir, folders), args.path].join("\0");
          let result: Promise<ResolveResult> | undefined = resolved.get(key);
          if (result === undefined) {
            result = resolve(build, args, nested);
            resolved.set(key, result);
          }
          return result;
        },
      );
    },
  };
}
type OnResolve = Parameters<EsbuildPluginBuild["onResolve"]>[1];
type ResolveArgs = Parameters<OnResolve>[0];

type ResolveResult = Exclude<Awaited<ReturnType<OnResolve>>, null | undefined>;

/** Resolve one import as its source would. */
async function resolve(
  build: EsbuildPluginBuild,
  args: ResolveArgs,
  nested: symbol,
): Promise<ResolveResult> {
  const found = await build.resolve(args.path, {
    kind: args.kind,
    importer: args.importer,
    resolveDir: args.resolveDir,
    pluginData: nested,
  });
  if (found.errors.length !== 0) return { errors: found.errors };
  if (found.external || !found.path.split(path.sep).includes("node_modules"))
    return { path: found.path, external: found.external };
  // Node evaluates an import whatever its package's `sideEffects` says, so the
  // hint is left out: a TensorFlow backend registers itself by being imported.
  return {
    path: pathToFileURL(found.path).href,
    external: true,
    sideEffects: true,
  };
}

/**
 * The specifiers that can name an installed package: those the tested package
 * and the workspace packages it reaches declare, and package `imports`.
 *
 * A callback costs a round trip to esbuild's process, so the workspace's own
 * imports, most of the program, must not match.
 */
function specifiers(root: string): RegExp {
  const names: Set<string> = new Set();
  const visited: Set<string> = new Set();
  const visit = (folder: string): void => {
    if (visited.has(folder)) return;
    visited.add(folder);
    const manifest: IManifest = JSON.parse(
      fs.readFileSync(path.join(folder, "package.json"), "utf8"),
    );
    for (
      const name of
      Object.keys({
        ...manifest.dependencies,
        ...manifest.devDependencies,
      })
    ) {
      const link: string = path.join(folder, "node_modules", name);
      if (!fs.existsSync(link)) continue;
      const real: string = fs.realpathSync(link);
      if (real.split(path.sep).includes("node_modules")) names.add(name);
      else visit(real);
    }
  };
  visit(fs.realpathSync(root));
  // Every suite imports Vitest, which Node resolves from the bundle's folder.
  names.delete("vitest");
  const escaped: string[] = [...names].map((name: string): string =>
    name.replace(/[.*+?^${}()|[\]\\/]/gu, "\\$&"),
  );
  return new RegExp(`^(?:#|(?:${escaped.join("|")})(?:/|$))`);
}

/** The nearest folder at or above a source with a manifest of its own. */
function packageFolder(folder: string, known: Map<string, string>): string {
  let found: string | undefined = known.get(folder);
  if (found === undefined) {
    const parent: string = path.dirname(folder);
    found =
      parent === folder || fs.existsSync(path.join(folder, "package.json"))
        ? folder
        : packageFolder(parent, known);
    known.set(folder, found);
  }
  return found;
}

/** The manifest fields that name a package's dependencies. */
interface IManifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}
