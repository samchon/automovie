import type { Plugin } from "esbuild";
import { readFileSync } from "node:fs";

import type { ISourcePositions } from "./ISourcePositions";

/** Write positions into the production's sources as esbuild bundles them. */
export function createPositionBundlePlugin(
  positions: ISourcePositions,
): Plugin {
  return {
    name: "automovie-positions",
    setup(build): void {
      // esbuild reads a filter as a Go expression, and Go has no flag `u`.
      build.onLoad({ filter: /\.[cm]?[jt]s$/, namespace: "file" }, (
        { path: file },
      ) => {
        const contents: string | undefined = positions(file, (): string =>
          readFileSync(file, "utf8"),
        );
        return contents === undefined
          ? undefined
          : { contents, loader: file.endsWith("ts") ? "ts" : "js" };
      });
    },
  };
}
