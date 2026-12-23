import * as path from "node:path";

import type { EsbuildLoadArgs } from "./EsbuildLoadArgs";
import type { EsbuildLoadResult } from "./EsbuildLoadResult";
import type { EsbuildPlugin } from "./EsbuildPlugin";
import type { EsbuildPluginBuild } from "./EsbuildPluginBuild";
import { escapePattern } from "./escapePattern.ts";
import { sourceLocation } from "./sourceLocation.ts";

/**
 * Load the few sources a bundle cannot take as they are.
 *
 * @param broken The errors of each source that does not compile. It becomes a
 * module that throws them.
 * @param located The sources that read their own location.
 */
export function rewrittenSources(
  broken: ReadonlyMap<string, string[]>,
  located: ReadonlySet<string>,
): EsbuildPlugin {
  return {
    name: "automovie:rewritten-sources",
    setup(build: EsbuildPluginBuild): void {
      const files: string[] = [...broken.keys(), ...located].map(escapePattern);
      if (files.length === 0) return;
      // Name the files exactly: a callback costs a round trip per source.
      build.onLoad(
        { filter: new RegExp(`^(?:${files.join("|")})$`) },
        async (args: EsbuildLoadArgs): Promise<EsbuildLoadResult> => {
          const errors: string[] | undefined = broken.get(args.path);
          // A CommonJS module names no exports, so its importers still link.
          const contents: string =
            errors === undefined
              ? await sourceLocation(build.esbuild, args.path)
              : `module.exports = {};throw new SyntaxError(${JSON.stringify(errors.join("\n"))});`;
          return { contents, loader: "js", resolveDir: path.dirname(args.path) };
        },
      );
    },
  };
}
