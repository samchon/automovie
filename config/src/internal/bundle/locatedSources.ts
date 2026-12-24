import * as fs from "node:fs";
import { SourceMap, type SourceMapping } from "node:module";
import * as path from "node:path";

import type { ILocationMarker } from "./ILocationMarker";
import { LOCATION_MARKERS } from "./LOCATION_MARKERS.ts";
import { escapePattern } from "./escapePattern.ts";

/**
 * List the bundled sources that read their own location, which the bundle
 * spells with `LOCATION_MARKERS`, or call `require`, which resolves from that
 * location and which esbuild spells `__require`.
 *
 * @param outdir The bundle's folder.
 * @returns The sources' absolute paths.
 */
export function locatedSources(outdir: string): Set<string> {
  const located: Set<string> = new Set();
  const markers: string = Object.values(LOCATION_MARKERS)
    .map(({ marker }: ILocationMarker): string => escapePattern(marker))
    .join("|");
  const reads: RegExp = new RegExp(`\\b(?:${markers}|__require)\\b`, "gu");
  for (const name of fs.readdirSync(outdir)) {
    if (!name.endsWith(".mjs")) continue;
    const code: string = fs.readFileSync(path.join(outdir, name), "utf8");
    if (code.search(reads) < 0) continue;
    const map: SourceMap = new SourceMap(
      JSON.parse(fs.readFileSync(path.join(outdir, `${name}.map`), "utf8")),
    );
    for (const [line, text] of code.split("\n").entries())
      for (const { index } of text.matchAll(reads)) {
        const entry: SourceMapping | object = map.findEntry(line, index);
        // esbuild's own `__require` helper precedes every mapped line.
        if ("originalSource" in entry)
          located.add(path.resolve(outdir, entry.originalSource));
      }
  }
  return located;
}
