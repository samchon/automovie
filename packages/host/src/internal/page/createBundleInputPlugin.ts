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
      build.onEnd(({ errors, metafile }): void => {
        if (errors.length === 0 && metafile !== undefined)
          tell(
            Object.keys(metafile.inputs)
              .filter((input) => !/^[^/\\]{2,}:/u.test(input))
              .map((input) => path.resolve(folder, input)),
          );
      });
    },
  };
}
