import * as fs from "node:fs";
import { SourceMap, type SourceMapping } from "node:module";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

import type { ILocationMarker } from "./ILocationMarker";
import { LOCATION_MARKERS } from "./LOCATION_MARKERS.ts";
import { escapePattern } from "./escapePattern.ts";

/**
 * Write into a finished bundle the location that each of its sources had.
 *
 * A source that finds files beside itself, or requires them, runs from a bundle
 * in another folder. The bundle spells its location with `LOCATION_MARKERS` and
 * its `require` with `__require`. The map tells which source each of them comes
 * from, so nothing is built again. No line is added, so the map keeps naming
 * the lines of the sources.
 *
 * @param outdir The bundle's folder.
 */
export function writeLocations(outdir: string): void {
  const markers: ReadonlyMap<string, ILocationMarker> = new Map(
    Object.values(LOCATION_MARKERS).map(
      (one: ILocationMarker): [string, ILocationMarker] => [one.marker, one],
    ),
  );
  // A name in quotes is text of a source.
  const reads: RegExp = new RegExp(
    `(?<![\\w$"'\`])(?:${[...markers.keys(), REQUIRE].map(escapePattern).join("|")})(?![\\w$"'\`])`,
    "gu",
  );
  for (const name of fs.readdirSync(outdir)) {
    if (!name.endsWith(".mjs")) continue;
    const file: string = path.join(outdir, name);
    const code: string = fs.readFileSync(file, "utf8");
    if (code.search(reads) < 0) continue;
    const map: SourceMap = new SourceMap(
      JSON.parse(fs.readFileSync(`${file}.map`, "utf8")),
    );
    let requires: boolean = false;
    const lines: string[] = code.split("\n").map((
      text: string,
      line: number,
    ): string =>
      text.replace(reads, (read: string, index: number): string => {
        const entry: SourceMapping | object = map.findEntry(line, index);
        // esbuild's own `__require` helper precedes every mapped line.
        if (!("originalSource" in entry)) return read;
        const source: string = path.resolve(outdir, entry.originalSource);
        const marker: ILocationMarker | undefined = markers.get(read);
        if (marker !== undefined) return JSON.stringify(marker.value(source));
        // The lists by which chunks hand the helper on lie on lines without a source.
        if (
          entry.generatedLine !== line && !/^[.(]/u.test(text.slice(index + read.length))
        )
          return read;
        requires = true;
        return `${CREATE_REQUIRE}(${JSON.stringify(pathToFileURL(source).href)})`;
      }),
    );
    if (requires)
      lines[0] =
        `import { createRequire as ${CREATE_REQUIRE} } from "node:module";${lines[0]}`;
    fs.writeFileSync(file, lines.join("\n"));
  }
}

/** How esbuild spells the `require` of a source in a module. */
const REQUIRE: string = "__require";

const CREATE_REQUIRE: string = "__automovieCreateRequire";
