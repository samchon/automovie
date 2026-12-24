import { AutoMovieCompilerMotionLayout, AutoMovieCompilerMotionLoading } from "@automovie/compiler";
import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { writeStagedSimulation } from "./writeStagedSimulation";

const LOCATION = { file: "ball.ts", line: 1, column: 1 };

/** A ball that leaves a height of 1 m upward and flies freely for some seconds. */
function fly(end: number): IAutoMovieStaging {
  return {
    type: "staging", id: "flight", location: LOCATION, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "end" },
    bodies: [{
      id: "ball", location: LOCATION,
      rig: {
        type: "rig", id: "ball", location: LOCATION,
        links: [{ id: "ball", solids: [], mass: { mass: 0.4, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: { x: 0, y: 0, z: 0 } } }],
      },
      start: {
        in: { type: "world" }, place: { position: { x: 3, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        velocity: { linear: { x: 0, y: 6, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
      },
    }],
    statements: [{ type: "instant", id: "end", location: LOCATION, at: { type: "second", second: end } }],
  };
}

async function write(
  props: Partial<Omit<Parameters<typeof writeStagedSimulation>[0], "output">>,
  check: (result: Awaited<ReturnType<typeof writeStagedSimulation>>, output: string) => Promise<void>,
): Promise<void> {
  const folder: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-staged-physics-")));
  const output: string = path.join(folder, "out", "ball.amphys");
  try {
    await check(await writeStagedSimulation({
      input: { declarations: [fly(1)], staging: "flight" }, program: "one", maximumBytes: 1e9, ...props, output,
    }), output);
  } finally {
    await fs.rm(folder, { recursive: true, force: true });
  }
}

describe("The archive of a staging", () => {
  test("its manifest tells what opens it", async () => {
    await write({}, async (result, output) => {
      assert.ok(result.success);
      assert.equal(await fs.readFile(`${output}.json`, "utf8"), result.value);
      const manifest = JSON.parse(result.value) as { identity: string; protocol: string; program: string; duration: number; bytes: number; findings: unknown[] };
      const bytes: Uint8Array = new Uint8Array(await fs.readFile(output));
      assert.deepEqual([manifest.duration, manifest.bytes, manifest.findings], [1, bytes.length, []]);
      assert.equal(manifest.protocol, AutoMovieCompilerMotionLayout.read({ identity: "one" }).value);
      const loaded = AutoMovieCompilerMotionLoading.load({ bytes, identity: manifest.program });
      assert.ok(loaded.success);
      assert.equal(loaded.value.motion.digest, manifest.identity);
    });
  });

  test("a motion over its limit comes back and nothing is written", async () => {
    await write({ maximumBytes: 16 }, async (result, output) => {
      assert.ok(!result.success && result.value !== null && typeof result.value !== "string" && "motion" in result.value);
      assert.equal(result.errors.at(-1)!.kind, "budget");
      assert.deepEqual(result.value.motion.interval, { start: 0, end: 1 });
      await assert.rejects(fs.access(output), { code: "ENOENT" });
    });
  });

  test("a staging that nobody declares has nothing to write", async () => {
    await write({ input: { declarations: [fly(1)], staging: "walk" } }, async (result, output) => {
      assert.ok(!result.success && result.value === null && result.errors.length > 0);
      await assert.rejects(fs.access(output), { code: "ENOENT" });
    });
  });
});
