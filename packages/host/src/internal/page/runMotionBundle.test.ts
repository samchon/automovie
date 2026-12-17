import type { IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "vitest";

import { runMotionBundle } from "./runMotionBundle";

test("motion bundles resolve their CommonJS paths from the production entry", async (): Promise<void> => {
  const filename: string = path.resolve("src", "motion-tracks", "track.ts");
  const bytes: Buffer = await runMotionBundle(
    filename,
    `module.exports.default = [
       __filename,
       __dirname,
       module.filename,
       require("node:path").resolve(__dirname, "sibling.ts")
     ]`,
    (line: string): never => assert.fail(line),
  );
  assert.deepEqual(JSON.parse(bytes.toString()), [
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
  const track: Promise<Buffer> = runMotionBundle(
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
       return structuredClone({ samples: [require("node:path").basename("data/take")] });
     });`,
    (line: string): void => { lines.push(line); },
  );
  const first: string[] = [
    'motion ["actor","reach",1]',
    "  root error actor reach #1 hand too far move closer",
  ];
  assert.deepEqual(lines, first);
  assert.equal(host.__automovieMotionProgress, previous);
  const second: Promise<Buffer> = runMotionBundle(
    path.resolve("second.ts"),
    "exports.default = []",
    (line: string): never => assert.fail(line),
  );
  assert.equal((await track).toString(), '{"samples":["take"]}');
  assert.deepEqual(lines, [...first, ...first]);
  assert.equal((await second).toString(), "[]");
  assert.equal(host.__automovieMotionProgress, previous);
});

test("motion preparation rejects missing data, non-JSON tracks and failed modules", async (): Promise<void> => {
  function run(source: string): Promise<Buffer> {
    return runMotionBundle(path.resolve("track.ts"), source, (line: string): never => assert.fail(line));
  }
  await assert.rejects(run(""), /must default-export prepared tracks/u);
  for (const value of ["new Map()", "new Set()", "new Uint8Array(2)", "Symbol()", "() => 0"])
    await assert.rejects(run(`exports.default = { samples: [${value}] }`), /plain track data/u);
  await assert.rejects(run('throw new Error("bad input")'), /bad input/u);
  await assert.rejects(run('exports.default = Promise.reject(new Error("bad pose"))'), /bad pose/u);
});
