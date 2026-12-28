import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import type { ISdkManifest } from "../surface/ISdkManifest";
import { readSdkPackage } from "../surface/readSdkPackage.ts";
import { readMemberPatterns } from "./readMemberPatterns.ts";
import { readWorkspaceMembers } from "./readWorkspaceMembers.ts";

test("retains each published manifest from one workspace read and sees the next edit", () => {
  for (const size of [8, 16]) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "published-"));
    try {
      fs.writeFileSync(path.join(root, "pnpm-workspace.yaml"), "packages:\n  - 'packages/*'\n");
      for (let i = 0; i <= size; ++i) {
        const dir = path.join(root, "packages", String(i));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({
          name: String(i), private: i === size, files: ["lib"],
          publishConfig: { exports: { ".": { types: "./lib/index.d.ts" } } },
        }));
      }
      for (const name of ["0", "edited"]) {
        const published = new Map<string, ISdkManifest>();
        const members = readWorkspaceMembers(root, published);
        assert.equal(members.length, size + 1);
        assert.equal(published.size, size);
        assert.ok(!published.has(`packages/${size}`));
        const manifest = published.get("packages/0")!;
        assert.equal(readSdkPackage(false, manifest).name, name);
        fs.writeFileSync(path.join(root, "packages/0/package.json"),
          JSON.stringify({ ...manifest, name: "edited" }));
      }
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  }
});

test("lists each folder with a manifest and says which is never published", (): void => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "members-"));
  try {
    fs.writeFileSync(path.join(root, "pnpm-workspace.yaml"), "packages:\n  - site\n  # the published ones\n  - 'packages/*'\ncatalogs:\n  - other\n");
    for (const [folder, manifest] of [
      ["site", { name: "site", private: true }],
      ["packages/shape", { name: "@unit/shape" }],
      ["packages/bench", { name: "@unit/bench", private: true }],
      ["packages/old/node_modules/.cache", undefined],
    ] as const) {
      fs.mkdirSync(path.join(root, folder), { recursive: true });
      if (manifest)
        fs.writeFileSync(path.join(root, folder, "package.json"), JSON.stringify(manifest));
    }
    assert.deepEqual(readWorkspaceMembers(root), [
      { name: "@unit/bench", folder: "packages/bench", pattern: "packages/*", private: true },
      { name: "@unit/shape", folder: "packages/shape", pattern: "packages/*", private: false },
      { name: "site", folder: "site", pattern: "site", private: true },
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("refuses a workspace entry it cannot follow", (): void => {
  for (const entry of ["packages/**", "!packages/old", "{a,b}"])
    assert.throws(() => readMemberPatterns(`packages:\n  - "${entry}"\n`), /neither a folder/u);
  assert.throws(() => readMemberPatterns("catalogs:\n  a: 1\n"), /lists no packages/u);
});
