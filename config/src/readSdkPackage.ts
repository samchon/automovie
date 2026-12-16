import assert from "node:assert/strict";
import type { Dirent } from "node:fs";
import path from "node:path";

import type { ISdkManifest } from "./ISdkManifest.ts";
import type { ISdkPackage } from "./ISdkPackage.ts";

/**
 * Resolve an SDK manifest to the exact entries inspected in source or output.
 * Supply the direct directory listing only when the manifest is absent.
 */
export function readSdkPackage(
  folder: string,
  built: boolean,
  source: string | readonly Pick<Dirent, "name" | "isDirectory">[],
): ISdkPackage | null {
  if (typeof source !== "string") {
    if (source.length > 0 && source.every(
      (entry: Pick<Dirent, "name" | "isDirectory">): boolean =>
        entry.isDirectory() && (entry.name === "lib" || entry.name === "node_modules"),
    )) return null;
    throw new Error(`packages/${folder}/package.json is missing`);
  }
  const manifest: ISdkManifest = JSON.parse(source);
  assert.ok(manifest.publishConfig.exports["."], `${manifest.name} has no root export`);
  assert.ok(manifest.files.includes("lib"), `${manifest.name} does not ship lib`);
  const entries: string[] = [];
  for (const [key, entry] of Object.entries(manifest.publishConfig.exports)) {
    if (key === "./package.json") continue;
    assert.ok(typeof entry !== "string" && entry.types && entry.types.startsWith("./lib/"),
      `${manifest.name} ${key} needs a declaration entry`);
    const file: string = entry.types.slice("./lib/".length);
    if (key === ".") assert.equal(file, "index.d.ts");
    entries.push(built ? file : file.replace(/\.d\.ts$/u, ".ts"));
  }
  const bins: string[] = Object.values(manifest.publishConfig.bin ?? {}).map(
    (entry: string): string => path.posix.relative("lib", entry).replace(/\.js$/u, built ? ".d.ts" : ".ts"),
  );
  return { name: manifest.name, files: manifest.files, entries, bins };
}
