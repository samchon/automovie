import * as fs from "node:fs";
import { SourceMap, type SourceMapping } from "node:module";
import * as path from "node:path";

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
  for (const name of fs.readdirSync(outdir)) {
    if (!name.endsWith(".mjs")) continue;
    const code: string = fs.readFileSync(path.join(outdir, name), "utf8");
    if (!/\b__(?:automovie(?:Dirname|Filename|Url)|require)\b/u.test(code))
      continue;
    const map: SourceMap = new SourceMap(
      JSON.parse(fs.readFileSync(path.join(outdir, `${name}.map`), "utf8")),
    );
    for (const [line, text] of code.split("\n").entries())
      for (
        const { index } of
        text.matchAll(/\b__(?:automovie(?:Dirname|Filename|Url)|require)\b/gu)
      ) {
        const entry: SourceMapping | object = map.findEntry(line, index);
        // esbuild's own `__require` helper precedes every mapped line.
        if ("originalSource" in entry)
          located.add(path.resolve(outdir, entry.originalSource));
      }
  }
  return located;
}
