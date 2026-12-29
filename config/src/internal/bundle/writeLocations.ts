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
    reads.lastIndex = 0;
    let match: RegExpExecArray | null = reads.exec(code);
    if (match === null) continue;
    const map: SourceMap = new SourceMap(
      JSON.parse(fs.readFileSync(`${file}.map`, "utf8")),
    );
    let requires: boolean = false;
    let changed: boolean = false;
    let line: number = 0;
    let lineStart: number = 0;
    let newline: number = code.indexOf("\n");
    let lastEmit: number = 0;
    const parts: string[] = [];
    for (; match !== null; match = reads.exec(code)) {
      const read: string = match[0];
      const at: number = match.index;
      // All markers on a generated line share the same next newline.
      while (newline !== -1 && newline < at) {
        ++line;
        lineStart = newline + 1;
        newline = code.indexOf("\n", lineStart);
      }
      const entry: SourceMapping | object = map.findEntry(line, at - lineStart);
      // esbuild's own `__require` helper precedes every mapped line.
      if (!("originalSource" in entry)) continue;
      const source: string = path.resolve(outdir, entry.originalSource);
      const marker: ILocationMarker | undefined = markers.get(read);
      let replacement: string;
      if (marker !== undefined) replacement = JSON.stringify(marker.value(source));
      else {
        // The lists by which chunks hand the helper on lie on lines without a source.
        const next: string | undefined = code[at + read.length];
        if (entry.generatedLine !== line && next !== "." && next !== "(") continue;
        requires = true;
        replacement = `${CREATE_REQUIRE}(${JSON.stringify(pathToFileURL(source).href)})`;
      }
      changed = true;
      if (at > lastEmit) parts.push(code.slice(lastEmit, at));
      parts.push(replacement);
      lastEmit = at + read.length;
    }
    if (!changed) continue;
    if (lastEmit < code.length) parts.push(code.slice(lastEmit));
    const prefix: string = requires
      ? `import { createRequire as ${CREATE_REQUIRE} } from "node:module";`
      : "";
    fs.writeFileSync(file, prefix + parts.join(""));
  }
}

/** How esbuild spells the `require` of a source in a module. */
const REQUIRE: string = "__require";

const CREATE_REQUIRE: string = "__automovieCreateRequire";
