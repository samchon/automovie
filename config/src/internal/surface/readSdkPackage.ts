import { minimatch } from "minimatch";
import assert from "node:assert/strict";
import path from "node:path";

import type { ISdkManifest } from "./ISdkManifest";
import type { ISdkPackage } from "./ISdkPackage";

/**
 * Resolve an SDK manifest to the exact entries inspected in source or output.
 *
 * A module needs a declaration entry. An exported file that is no module, such
 * as a guide, a style sheet or a schema, is data, which `files` must cover. A
 * later pattern of `files` overrides an earlier one, and one that begins with
 * `!` takes files out.
 */
export function readSdkPackage(
  built: boolean,
  source: string | ISdkManifest,
): ISdkPackage {
  const manifest: ISdkManifest = typeof source === "string" ? JSON.parse(source) : source;
  assert.ok(
    manifest.publishConfig.exports["."],
    `${manifest.name} has no root export`,
  );
  assert.ok(
    manifest.files.includes("lib"),
    `${manifest.name} does not ship lib`,
  );
  const entries: string[] = [];
  const data: string[] = [];
  for (const [key, entry] of Object.entries(manifest.publishConfig.exports)) {
    if (typeof entry === "string" && !/\.[cm]?[jt]sx?$/u.test(entry)) {
      const file: string = entry.replace(/^\.\//u, "");
      // A package manager packs the manifest whatever `files` says.
      if (file !== "package.json")
        assert.ok(
          manifest.files.filter((pattern: string): boolean =>
            covers(pattern.replace(/^!/u, ""), file)).at(-1)?.startsWith("!") === false,
          `${manifest.name} ${key} is not covered by files`,
        );
      data.push(file);
      continue;
    }
    assert.ok(
      typeof entry !== "string" && entry.types && entry.types.startsWith("./lib/"),
      `${manifest.name} ${key} needs a declaration entry`,
    );
    const file: string = entry.types.slice("./lib/".length);
    if (key === ".") assert.equal(file, "index.d.ts");
    entries.push(built ? file : file.replace(/\.d\.ts$/u, ".ts"));
  }
  const bins: string[] = Object.values(manifest.publishConfig.bin ?? {}).map(
    (entry: string): string =>
      path.posix.relative("lib", entry).replace(
        /\.js$/u,
        built ? ".d.ts" : ".ts",
      ),
  );
  return { name: manifest.name, files: manifest.files, entries, bins, data };
}

/** Whether a pattern names a file, or a folder above it. */
function covers(pattern: string, file: string): boolean {
  return file === pattern ||
    file.startsWith(pattern + "/") ||
    minimatch(file, pattern, { dot: true });
}
