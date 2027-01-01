import type { IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import type { IMotionModule } from "./IMotionModule";
import { readMotionModule } from "./readMotionModule";
import { runMotionBundle } from "./runMotionBundle";

test("motion bundles resolve their CommonJS paths from the production entry", async (): Promise<void> => {
  const filename: string = path.resolve("src", "motion-tracks", "track.ts");
  const source: IMotionModule = readMotionModule(await runMotionBundle(
    filename,
    `module.exports.default = { staging: "take", declarations: [
       __filename,
       __dirname,
       module.filename,
       require("node:path").resolve(__dirname, "sibling.ts")
     ] }`,
    (line: string): never => assert.fail(line),
  ));
  assert.ok(source.type === "staging");
  assert.deepEqual(source.declarations, [
    filename,
    path.dirname(filename),
    filename,
    path.resolve("src", "motion-tracks", "sibling.ts"),
  ]);
});

test("motion findings arrive on the caller's stack and stay local across async exports", async (): Promise<void> => {
  const host: IAutoMoviePreparationHost = globalThis as IAutoMoviePreparationHost;
  const previous: IAutoMoviePreparationHost["__automovieMotionProgress"] =
    host.__automovieMotionProgress;
  const lines: string[] = [];
  const track: Promise<unknown> = runMotionBundle(
    path.resolve("first.ts"),
    `const report = () => globalThis.__automovieMotionProgress({
       type: "findings", errors: [{
         kind: "parameter", severity: "error",
         path: "hand", reason: "too far", fix: "move closer"
       }]
     });
     report();
     module.exports.default = Promise.resolve().then(() => {
       report();
       return structuredClone({ staging: "take", declarations: [require("node:path").basename("data/take")] });
     });`,
    (line: string): void => { lines.push(line); },
  );
  const first: string[] = [
    "motion hand",
    "  error parameter too far move closer",
  ];
  assert.deepEqual(lines, first);
  assert.equal(host.__automovieMotionProgress, previous);
  const second: Promise<unknown> = runMotionBundle(
    path.resolve("second.ts"),
    "exports.default = { staging: 'other', declarations: [] }",
    (line: string): never => assert.fail(line),
  );
  assert.deepEqual(await track, { staging: "take", declarations: ["take"] });
  assert.deepEqual(lines, [...first, ...first]);
  assert.deepEqual(await second, { staging: "other", declarations: [] });
  assert.equal(host.__automovieMotionProgress, previous);
});

test("reports external file reads and marks a non-path read as unknown", async (): Promise<void> => {
  const file: string = path.resolve("package.json");
  const reads: (string | null)[] = [];
  const value: unknown = await runMotionBundle(
    path.resolve("reader.ts"),
    `const fs = require("node:fs");
     try { fs.readFileSync(${JSON.stringify(file)}, "utf8"); } catch {}
     try { fs.readFileSync(999999); } catch {}
     exports.default = { read: true };`,
    (line: string): never => assert.fail(line),
    (read: string | null): void => { reads.push(read); },
  );
  assert.deepEqual(value, { read: true });
  assert.deepEqual(reads, [file, null]);
});

test("preserves native methods and promise aliases but marks their reads unverified", async () => {
  const file = path.resolve("package.json");
  const reads: (string | null)[] = [];
  const value = await runMotionBundle(
    path.resolve("reader.ts"),
    `const fs = require("fs");
     const promises = require("node:fs/promises");
     const file = ${JSON.stringify(file)};
     exports.default = promises.readFile(file, "utf8").then(text => [
       fs === require("node:fs"),
       promises === fs.promises,
       promises.readFile === fs.promises.readFile,
       fs.realpathSync.native(file),
       text,
     ]);`,
    (line): never => assert.fail(line),
    (read) => { reads.push(read); },
    (): never => assert.fail("no synchronous whole-file witness"),
  );
  assert.deepEqual(value, [true, true, true, fs.realpathSync.native(file), fs.readFileSync(file, "utf8")]);
  assert.deepEqual(reads, [file, null, null]);
});

test("a bundle gives any default export, and a failed module fails", async (): Promise<void> => {
  function run(source: string): Promise<unknown> {
    return runMotionBundle(path.resolve("track.ts"), source, (line: string): never => assert.fail(line));
  }
  assert.deepEqual(await run("exports.default = [-0, Infinity, new Uint8Array([17])]"), [-0, Infinity, new Uint8Array([17])]);
  assert.equal(await run(""), undefined);
  await assert.rejects(run('throw new Error("bad input")'), /bad input/u);
  await assert.rejects(run('exports.default = Promise.reject(new Error("bad pose"))'), /bad pose/u);
});
