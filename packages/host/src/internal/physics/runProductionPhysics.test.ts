import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { runProductionPhysics } from "./runProductionPhysics";

/** A ball that leaves a height of 1 m upward and flies freely for a second. */
const INPUT: string = `
const location = { file: "input.mjs", line: 1, column: 1 };
const still = { x: 0, y: 0, z: 0 };
export function createSimulation() {
  return {
    staging: "flight",
    declarations: [{
      type: "staging", id: "flight", location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "end" },
      bodies: [{
        id: "ball", location,
        rig: {
          type: "rig", id: "ball", location,
          links: [{ id: "ball", solids: [], mass: { mass: 0.4, centre: still, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: still } }],
        },
        start: {
          in: { type: "world" }, place: { position: { x: 3, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          velocity: { linear: { x: 0, y: 6, z: 0 }, angular: still },
        },
      }],
      statements: [{ type: "instant", id: "end", location, at: { type: "second", second: 1 } }],
    }],
  };
}
`;

describe("runProductionPhysics", () => {
  test("writes the archive of the staging that a module returns, and a manifest beside it", async () => {
    await withProduction(INPUT, async (root: string): Promise<void> => {
      const result = await runProductionPhysics(root, {
        file: "input.mjs",
        destination: "out/ball.amphys",
      });
      assert.ok(result.success);
      const output: string = path.join(root, "out", "ball.amphys");
      assert.equal(await fs.readFile(`${output}.json`, "utf8"), result.value);
      const manifest = JSON.parse(result.value) as { duration: number; bytes: number };
      assert.equal(manifest.duration, 1);
      assert.equal(manifest.bytes, (await fs.readFile(output)).length);
    });
  });

  test("refuses a module without createSimulation", async () => {
    await withProduction("export const nothing = 1;", async (root: string): Promise<void> => {
      await assert.rejects(
        runProductionPhysics(root, { file: "input.mjs", destination: "ball.amphys" }),
        { message: "Input module must export createSimulation()." },
      );
    });
  });
});

async function withProduction(
  input: string,
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-physics-")),
  );
  try {
    await fs.writeFile(
      path.join(root, "package.json"),
      '{"name":"film","type":"module"}',
    );
    await fs.writeFile(path.join(root, "input.mjs"), input);
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
