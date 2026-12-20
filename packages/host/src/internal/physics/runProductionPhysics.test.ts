import type { IAutoMoviePhysicalPlayback } from "@automovie/interface";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { runProductionPhysics } from "./runProductionPhysics";

/*
 * One unit sphere rests in free space for three 1/30 s steps. The module
 * counts its evaluations on `globalThis`, so a case can tell a refusal before
 * import from one after it.
 */
const INPUT: string = `
globalThis.automoviePhysicsImports = (globalThis.automoviePhysicsImports ?? 0) + 1;
const origin = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const location = { file: "input.mjs", line: 1, column: 1 };
export function createSimulation() {
  return {
    performance: "trial",
    window: 0,
    declarations: [{
      type: "performance", id: "trial", location,
      performers: [{
        id: "ball", location,
        source: {
          type: "spawn", frame: origin,
          subject: {
            type: "model", id: "sphere", name: "Ball", location,
            draw: { family: "ball", units: {} },
            parts: [{ id: "root", shape: { type: "sphere", radius: 0.1 } }],
            physics: { mass: 1, material: "rubber" },
          },
        },
        actions: [{
          id: "rest", location, bindings: [],
          program: {
            type: "program", id: "hold", location,
            parameters: [
              { type: "seconds", name: "start", clock: "local", default: 0 },
              { type: "seconds", name: "end", clock: "local", default: 0.1 },
            ],
            commands: [{
              id: "pose", location, type: "hold", start: "start", end: "end",
              constant: {
                type: "transform", value: origin,
                channel: {
                  type: "transform", entity: "ball", name: "root",
                  fromFrame: "ball", toFrame: "world",
                },
              },
            }],
            outputs: ["pose"],
          },
        }],
      }],
      simulations: [{
        kind: "simulated", start: 0, end: 0.1, step: 1 / 30,
        subjects: { ball: {
          strength: 0, rootStiffness: 0, rootDamping: 0,
          maximumRootForce: 0, complianceDuration: 0, complianceStrength: 0,
        } },
      }],
    }],
  };
}
`;

declare global {
  // eslint-disable-next-line no-var
  var automoviePhysicsImports: number | undefined;
}

interface IManifest {
  identity: string;
  protocol: string;
  duration: number;
  rate: number;
  bytes: number;
}

describe("runProductionPhysics", () => {
  test("writes the archive and a manifest that describes it", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const result = await runProductionPhysics(root, {
        file: "input.mjs",
        destination: "out/ball.amphys",
      });
      assert(result.success);
      const text = result.value;
      const archive: Buffer = await fs.readFile(
        path.join(root, "out", "ball.amphys"),
      );
      assert.equal(
        await fs.readFile(path.join(root, "out", "ball.amphys.json"), "utf8"),
        text,
      );
      const manifest: IManifest = JSON.parse(text);
      assert.ok(manifest.protocol.length > 0);
      assert.equal(manifest.duration, 0.1);
      assert.equal(manifest.rate, 30);
      assert.equal(manifest.bytes, archive.length);
      // The archive loads under the identity the manifest names.
      const compiler: AutoMovieCompiler = new AutoMovieCompiler();
      let playback: IAutoMoviePhysicalPlayback;
      try {
        const decoded: ReturnType<typeof compiler.motion.decodeSimulation> =
          compiler.motion.decodeSimulation(
            new Uint8Array(archive),
            manifest.identity,
            { maximumBytes: archive.length, maximumFrames: 4, maximumSegments: 1 },
          );
        assert(decoded.success);
        playback = decoded.value;
        assert.equal(compiler.motion.decodeSimulation(
          archive, "sha256:" + "0".repeat(64),
          { maximumBytes: archive.length, maximumFrames: 4, maximumSegments: 1 },
        ).success, false);
      } finally {
        compiler.close();
      }
      assert.equal(playback.identity, manifest.identity);
      assert.equal(playback.rate, manifest.rate);
      assert.equal(playback.end, manifest.duration);
      const terminal: ReturnType<typeof playback.at> = playback.at(playback.end);
      playback.at(0);
      assert.deepEqual(playback.at(playback.end), terminal);
    });
  });

  test("refuses an archive over the given byte budget", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const result = await runProductionPhysics(root, {
        file: "input.mjs",
        destination: "ball.amphys",
        maximumBytes: 16,
      });
      assert(!result.success);
      assert.equal(result.errors[0]!.domain, "physical-playback");
      assert.equal(result.errors[0]!.kind, "budget");
      assert(result.value !== null);
      assert.equal(result.value.end, 0.1);
      assert.equal(result.value.frames.length, 4);
      await assert.rejects(fs.access(path.join(root, "ball.amphys")), {
        code: "ENOENT",
      });
      await assert.rejects(fs.access(path.join(root, "ball.amphys.json")), {
        code: "ENOENT",
      });
    });
  });

  test("refuses a module without createSimulation", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(
        path.join(root, "empty.mjs"),
        "export const nothing = 1;\n",
      );
      await assert.rejects(
        runProductionPhysics(root, {
          file: "empty.mjs",
          destination: "ball.amphys",
        }),
        {
          message: "Input module must export createSimulation().",
        },
      );
    });
  });
});

async function withProduction(
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-physics-")),
  );
  globalThis.automoviePhysicsImports = undefined;
  try {
    await fs.writeFile(
      path.join(root, "package.json"),
      '{"name":"film","type":"module"}',
    );
    await fs.writeFile(path.join(root, "input.mjs"), INPUT);
    await run(root);
  } finally {
    globalThis.automoviePhysicsImports = undefined;
    await fs.rm(root, { recursive: true, force: true });
  }
}
