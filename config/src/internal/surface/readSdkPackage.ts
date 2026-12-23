import assert from "node:assert/strict";
import type { Dirent } from "node:fs";
import path from "node:path";

import type { ISdkManifest } from "./ISdkManifest";
import type { ISdkPackage } from "./ISdkPackage";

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
  assert.ok(
    manifest.publishConfig.exports["."],
    `${manifest.name} has no root export`,
  );
  assert.ok(
    manifest.files.includes("lib"),
    `${manifest.name} does not ship lib`,
  );
  const guides: Map<string, string> = new Map([
    ["./AGENTS.md", "AGENTS.md"],
    ["./.agents/skills/*.md", ".agents/skills/**/*.md"],
  ]);
  const published: ISdkManifest["publishConfig"]["exports"] = manifest.publishConfig.exports;
  if (Array.from(guides.keys()).some((key: string): boolean => Object.hasOwn(published, key)))
    for (const [key, pattern] of guides) {
      assert.ok(
        Object.hasOwn(published, key),
        `${manifest.name} missing guide export ${key}`,
      );
      assert.equal(
        published[key],
        key,
        `${manifest.name} ${key} must point to itself`,
      );
      assert.ok(
        manifest.files.includes(pattern),
        `${manifest.name} does not ship ${pattern}`,
      );
    }
  const entries: string[] = [];
  for (const [key, entry] of Object.entries(published)) {
    if (key === "./package.json" || guides.has(key)) continue;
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
  return { name: manifest.name, files: manifest.files, entries, bins };
}
