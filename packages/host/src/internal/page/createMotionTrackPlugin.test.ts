import assert from "node:assert/strict";
import * as fs from "node:fs";
import fsPromises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { test, vi } from "vitest";

import { createMotionTrackPlugin } from "./createMotionTrackPlugin";

test("resolves the production folder once for modules loaded together, and again after a failure", async (): Promise<void> => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-motion-plugin-"));
  const realpath = fsPromises.realpath;
  try {
    fs.writeFileSync(path.join(root, "package.json"), "{}");
    const files: string[] = ["a.ts", "b.ts", "c.ts", "d.ts"].map((name) => path.join(root, name));
    for (const file of files) fs.writeFileSync(file, "export const still = 1;\n");

    let failing: boolean = true;
    let resolutions: number = 0;
    vi.spyOn(fsPromises, "realpath").mockImplementation((async (target: string) => {
      if (target === path.resolve(root)) {
        ++resolutions;
        if (failing) throw new Error("The folder could not be resolved");
      }
      return realpath(target);
    }) as typeof fsPromises.realpath);
    syncBuiltinESMExports();

    const plugin = createMotionTrackPlugin(root, 1, async () => "sdk");
    const load = (file: string): Promise<string | null> =>
      (plugin.load as (id: string) => Promise<string | null>)(file);
    await assert.rejects(load(files[0]!), /could not be resolved/u);
    failing = false;
    resolutions = 0;
    // None asks for preparation, so each is left to the server.
    assert.deepEqual(await Promise.all(files.map(load)), [null, null, null, null]);
    assert.equal(resolutions, 1);
    await (plugin.closeBundle as () => Promise<void>)();
  } finally {
    vi.restoreAllMocks();
    syncBuiltinESMExports();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("reuses a verified motion entry bundle and prepared value across 8 and 16 loads", async (): Promise<void> => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-motion-reuse-"));
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
  try {
    fs.writeFileSync(path.join(root, "package.json"), "{}");
    const esbuildFolder: string = path.join(root, "node_modules", "esbuild");
    fs.mkdirSync(esbuildFolder, { recursive: true });
    const count: string = path.join(root, "esbuild-count.txt");
    fs.writeFileSync(count, "");
    fs.writeFileSync(path.join(esbuildFolder, "package.json"), JSON.stringify({ name: "esbuild", version: "1.0.0", main: "index.js" }));
    fs.writeFileSync(path.join(esbuildFolder, "index.js"), [
      'const fs = require("node:fs");',
      'const path = require("node:path");',
      "exports.version = '1.0.0';",
      "exports.build = async (options) => {",
      `  fs.appendFileSync(${JSON.stringify(count)}, ".");`,
      "  const entry = typeof options.entryPoints[0] === 'string' ? options.entryPoints[0] : options.entryPoints[0].in;",
      "  const text = fs.readFileSync(entry, 'utf8');",
      "  const inputs = { [path.relative(options.absWorkingDir, entry)]: {} };",
      "  for (const plugin of options.plugins ?? []) plugin.setup({ initialOptions: options, onLoad: () => {}, onResolve: () => {}, onEnd: (end) => end({ errors: [], metafile: { inputs } }) });",
      "  return { outputFiles: [{ text, contents: Buffer.from(text) }], metafile: { inputs } };",
      "};",
    ].join("\n"));
    const compilerFolder: string = path.join(root, "node_modules", "@automovie", "compiler");
    fs.mkdirSync(compilerFolder, { recursive: true });
    fs.writeFileSync(path.join(compilerFolder, "package.json"), JSON.stringify({ name: "@automovie/compiler", version: "1.0.0", main: "index.js" }));
    fs.writeFileSync(path.join(compilerFolder, "index.js"), [
      'const crypto = require("node:crypto");',
      "exports.AutoMovieCompiler = class {",
      "  static async refresh(identity, build) {",
      "    const bytes = new Uint8Array(await build());",
      "    return { success: true, value: { identity, compilerDigest: 'sha256:' + crypto.createHash('sha256').update(bytes).digest('hex'), bytes } };",
      "  }",
      "};",
    ].join("\n"));
    fs.mkdirSync(path.join(root, "src"), { recursive: true });
    const runs: string = path.join(root, "runs.txt");
    const entry: string = path.join(root, "src", "track.ts");
    const source: string = `"use prepared";\nrequire("node:fs").appendFileSync(${JSON.stringify(runs)}, "x");\nexports.default = { value: 1 };\n`;
    fs.writeFileSync(entry, source);
    const plugin = createMotionTrackPlugin(root, 1, async () => "sdk");
    const watched = new Set<string>();
    const load = (): Promise<string> => (plugin.load as (id: string) => Promise<string>).call(
      { addWatchFile: (file: string): void => { watched.add(file); } },
      entry,
    );
    const builds = (): number => fs.statSync(count).size;
    try {
      const first: string = await load();
      // One compiler bundle build and one entry bundle build.
      assert.equal(builds(), 2);
      assert.equal(fs.readFileSync(runs, "utf8"), "x");
      for (const count of [8, 16]) {
        for (let i = 0; i < count; ++i) assert.equal(await load(), first);
        assert.equal(builds(), 2);
        assert.equal(fs.readFileSync(runs, "utf8"), "x");
      }
      fs.writeFileSync(entry, source.replace("value: 1", "value: 2"));
      const changed: string = await load();
      assert.notEqual(changed, first);
      assert.equal(builds(), 3);
      assert.equal(fs.readFileSync(runs, "utf8"), "xx");
      const data = path.join(root, "value.json");
      fs.writeFileSync(data, "1");
      fs.writeFileSync(entry, source.replace("value: 1",
        `value: JSON.parse(require("node:fs").readFileSync(${JSON.stringify(data)}, "utf8"))`));
      const external = await load();
      assert.ok(watched.has(data));
      watched.clear();
      assert.equal(await load(), external);
      assert.ok(watched.has(data));
      const compiled = builds();
      fs.writeFileSync(data, "2");
      const modified = await load();
      assert.notEqual(modified, external);
      assert.equal(await load(), modified);
      assert.equal(builds(), compiled);
      assert.equal(fs.readFileSync(runs, "utf8"), "xxxx");
    } finally {
      await (plugin.closeBundle as () => Promise<void>)();
    }
  } finally {
    clock.mockRestore();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
