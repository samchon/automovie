import * as path from "node:path";

import type { EsbuildLoadArgs } from "./EsbuildLoadArgs";
import type { EsbuildLoadResult } from "./EsbuildLoadResult";
import type { EsbuildPlugin } from "./EsbuildPlugin";
import type { EsbuildPluginBuild } from "./EsbuildPluginBuild";
import { escapePattern } from "./escapePattern.ts";

/**
 * Let each source that does not compile become a module that throws its errors.
 *
 * @param broken The errors of each such source.
 */
export function brokenSources(
  broken: ReadonlyMap<string, string[]>,
): EsbuildPlugin {
  return {
    name: "automovie:broken-sources",
    setup(build: EsbuildPluginBuild): void {
      const files: string[] = [...broken.keys()].map(escapePattern);
      if (files.length === 0) return;
      // Name the files exactly: a callback costs a round trip per source.
      build.onLoad(
        { filter: new RegExp(`^(?:${files.join("|")})$`) },
        // A CommonJS module names no exports, so its importers still link.
        (args: EsbuildLoadArgs): EsbuildLoadResult => ({
          contents: `module.exports = {};throw new SyntaxError(${JSON.stringify(broken.get(args.path)!.join("\n"))});`,
          loader: "js",
          resolveDir: path.dirname(args.path),
        }),
      );
    },
  };
}
