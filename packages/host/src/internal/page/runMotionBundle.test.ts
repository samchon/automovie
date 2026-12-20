import type { IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "vitest";

import type { IMotionModule } from "./IMotionModule";
import { runMotionBundle } from "./runMotionBundle";

test("motion bundles resolve their CommonJS paths from the production entry", async (): Promise<void> => {
  const filename: string = path.resolve("src", "motion-tracks", "track.ts");
  const source: IMotionModule = await runMotionBundle(
    filename,
    `module.exports.default = { performance: "take", rates: [], declarations: [
       __filename,
       __dirname,
       module.filename,
       require("node:path").resolve(__dirname, "sibling.ts")
     ] }`,
    (line: string): never => assert.fail(line),
  );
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
  const track: Promise<IMotionModule> = runMotionBundle(
    path.resolve("first.ts"),
    `const report = () => globalThis.__automovieMotionProgress({
       type: "findings", errors: [{
         performer: "actor", act: "reach", instance: 1, severity: "error",
         path: "hand", reason: "too far", fix: "move closer"
       }]
     });
     report();
     module.exports.default = Promise.resolve().then(() => {
       report();
       return structuredClone({ performance: "take", rates: [], declarations: [require("node:path").basename("data/take")] });
     });`,
    (line: string): void => { lines.push(line); },
  );
  const first: string[] = [
    'motion ["actor","reach",1]',
    "  root error actor reach #1 hand too far move closer",
  ];
  assert.deepEqual(lines, first);
  assert.equal(host.__automovieMotionProgress, previous);
  const second: Promise<IMotionModule> = runMotionBundle(
    path.resolve("second.ts"),
    "exports.default = { performance: 'other', rates: [], declarations: [] }",
    (line: string): never => assert.fail(line),
  );
  assert.deepEqual((await track).declarations, ["take"]);
  assert.deepEqual(lines, [...first, ...first]);
  assert.deepEqual((await second).declarations, []);
  assert.equal(host.__automovieMotionProgress, previous);
});

test("motion preparation rejects missing data, invalid envelopes and failed modules", async (): Promise<void> => {
  function run(source: string): Promise<IMotionModule> {
    return runMotionBundle(path.resolve("track.ts"), source, (line: string): never => assert.fail(line));
  }
  const source: IMotionModule = await run(
    "exports.default = { performance: 'take', rates: [], declarations: [-0, Infinity, new Uint8Array([17])] }",
  );
  assert.deepEqual(source.declarations, [-0, Infinity, new Uint8Array([17])]);
  await assert.rejects(run(""), /must default-export declarations/u);
  for (const value of ["new Map()", "new Set()", "new Uint8Array(2)", "Symbol()", "() => 0"])
    await assert.rejects(run(`exports.default = { samples: [${value}] }`), /must default-export declarations/u);
  await assert.rejects(run('throw new Error("bad input")'), /bad input/u);
  await assert.rejects(run('exports.default = Promise.reject(new Error("bad pose"))'), /bad pose/u);
});
