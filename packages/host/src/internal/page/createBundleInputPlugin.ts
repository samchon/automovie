import type { Plugin } from "esbuild";
import * as path from "node:path";

/**
 * Tell the files that esbuild made a bundle from, by their full paths, after each
 * bundling that succeeded.
 *
 * Vite asks for the list only while it bundles, so its scan for dependencies, which
 * runs the same plugins, tells nothing. A module that Vite makes up itself carries
 * its namespace before its name and stands in no file.
 */
export function createBundleInputPlugin(
  tell: (files: readonly string[]) => void,
): Plugin {
  return {
    name: "automovie-bundle-inputs",
    setup(build): void {
      const folder: string =
        build.initialOptions.absWorkingDir ?? process.cwd();
      // esbuild reports resolved files only. Keep lexical resolution
      // candidates as well, including nearer packages and symlink paths.
      const candidates = new Set<string>();
      build.onResolve?.({ filter: /.*/ }, ({ path: specifier, resolveDir }) => {
        if (!resolveDir || specifier.startsWith("node:")) return;
        if (specifier.startsWith(".") || path.isAbsolute(specifier)) {
          const base = path.resolve(resolveDir, specifier);
          if (path.extname(base)) candidates.add(base);
          else
            for (const suffix of [".tsx", ".ts", ".jsx", ".js", ".css", ".json"])
              candidates.add(base + suffix);
          return;
        }
        if (!/^[a-zA-Z0-9@_-]/u.test(specifier) || specifier.includes(":")) return;
        const name = specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");
        for (let dir = resolveDir; ; dir = path.dirname(dir)) {
          candidates.add(path.join(dir, "node_modules", name, "package.json"));
          if (path.dirname(dir) === dir) break;
        }
      });
      build.onEnd(({ errors, metafile }): void => {
        if (errors.length === 0 && metafile !== undefined)
          tell([
            ...candidates,
            ...Object.keys(metafile.inputs)
              .filter((input) => !/^[^/\\]{2,}:/u.test(input))
              .map((input) => path.resolve(folder, input)),
          ]);
      });
    },
  };
}
