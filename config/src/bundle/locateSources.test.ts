import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "vitest";

import { loadEsbuild } from "../internal/bundle/loadEsbuild";
import { locateSources } from "./locateSources";

test("a source bundled into another folder reads its own location and keeps its texts", async (): Promise<void> => {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "locate-")));
  try {
    const home: string = path.join(root, "home");
    fs.mkdirSync(home);
    const file: string = path.join(home, "where.ts");
    fs.writeFileSync(path.join(home, "data.json"), JSON.stringify({ ok: true }));
    fs.writeFileSync(file, [
      "export const folder: string = __dirname;",
      "export const own: string = import.meta.dirname;",
      'export const text: string = "__dirname";',
      'export const data: { ok: boolean } = require("./data.json");',
    ].join("\n"));
    const shadow: string = path.join(home, "shadow.ts");
    fs.writeFileSync(shadow, [
      "export const folder: string = __dirname;",
      'export const label: string = "require";',
      "export function wrap(require: (name: string) => string): string { return require('ok'); }",
    ].join("\n"));
    const outfile: string = path.join(root, "away", "where.mjs");
    await loadEsbuild(process.cwd()).build({
      entryPoints: [file],
      outfile,
      bundle: true,
      format: "esm",
      platform: "node",
      plugins: [locateSources(/where\.ts$/u)],
    });
    const read: { folder: string; own: string; text: string; data: { ok: boolean } } = await import(pathToFileURL(outfile).href);
    assert.deepEqual({ ...read }, { folder: home, own: home, text: "__dirname", data: { ok: true } });
    const shadowOut: string = path.join(root, "away", "shadow.mjs");
    await loadEsbuild(process.cwd()).build({
      entryPoints: [shadow],
      outfile: shadowOut,
      bundle: true,
      format: "esm",
      platform: "node",
      plugins: [locateSources(/shadow\.ts$/u)],
    });
    const shadowCode: string = fs.readFileSync(shadowOut, "utf8");
    assert.ok(!shadowCode.includes("__automovieCreateRequire"));
    assert.ok(!shadowCode.includes("__automovieRequire"));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
