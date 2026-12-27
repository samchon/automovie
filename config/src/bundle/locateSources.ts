import * as fs from "node:fs";
import * as path from "node:path";

import { LOCATION_MARKERS } from "../internal/bundle/LOCATION_MARKERS.ts";
import { escapePattern } from "../internal/bundle/escapePattern.ts";
import { sourceLocation } from "../internal/bundle/sourceLocation.ts";
import type { ISourceLocator } from "./ISourceLocator";
import type { ISourceLocatorBuild } from "./ISourceLocatorBuild";
import type { ISourceLocatorLoaded } from "./ISourceLocatorLoaded";

/**
 * Let bundled sources read the location they had before the bundle.
 *
 * A source that finds files beside itself keeps finding them when its bundle
 * runs from another folder. Installed packages are left to other plugins.
 *
 * @param filter The absolute paths of the sources, as esbuild matches them.
 */
export function locateSources(filter: RegExp): ISourceLocator {
  // This only passes over sources. esbuild finds the names that are read.
  const names: RegExp = new RegExp(
    Object.keys(LOCATION_MARKERS).map(escapePattern).join("|"),
    "u",
  );
  // esbuild matches with Go, which always reads whole characters and refuses the
  // flag that asks for it.
  const matched: RegExp = new RegExp(
    filter.source,
    filter.flags.replace("u", ""),
  );
  return {
    name: "automovie:locate-sources",
    setup(build: ISourceLocatorBuild): void {
      build.onLoad(
        { filter: matched },
        async (
          args: { path: string },
        ): Promise<ISourceLocatorLoaded | undefined> => {
          if (args.path.split(/[\\/]/u).includes("node_modules"))
            return undefined;
          if (!names.test(await fs.promises.readFile(args.path, "utf8")))
            return undefined;
          return {
            contents: await sourceLocation(build.esbuild, args.path),
            loader: "js",
            resolveDir: path.dirname(args.path),
          };
        },
      );
    },
  };
}
