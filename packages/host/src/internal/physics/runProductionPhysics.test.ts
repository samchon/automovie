import type {
  IAutoMovieMotionSimulatedWindow,
  IAutoMoviePhysicalPlayback,
} from "@automovie/interface";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { takePerformance } from "../test/takePerformance";
import { runProductionPhysics } from "./runProductionPhysics";

/*
 * One kilogram of rubber rests in free space for three 1/30 s steps. The module
 * counts its evaluations on `globalThis`, so a case can tell a refusal before
 * import from one after it.
 *
 * The rigid, inelastic fixture has no compliant layer. The friction input
 * follows libuipc 60ff5bae apps/tests/sim_case/8_abd_multi_contact_model.cpp:49-53
 * (include/uipc/core/contact_tabular.h:36-39). No contact occurs in this case.
 */
function ballWindow(start: number): IAutoMovieMotionSimulatedWindow {
  return {
    kind: "simulated", start, end: start + 0.1, step: 1 / 30,
    world: {
      gravity: { x: 0, y: 0, z: 0 }, floor: -1,
      floorBounds: { min: { x: -1, z: -1 }, max: { x: 1, z: 1 }, thickness: 1 },
      maximumSteps: 3, maximumSegments: 1, substeps: 1,
      checkpointEvery: 3, yieldEvery: 3,
    },
    subjects: { ball: {
      materials: [{ id: "rubber", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      strength: 0, rootStiffness: 0, rootDamping: 0,
      maximumRootForce: 0, complianceDuration: 0, complianceStrength: 0,
    } },
  };
}

const INPUT: string = `
globalThis.automoviePhysicsImports = (globalThis.automoviePhysicsImports ?? 0) + 1;
export function createSimulation() {
  return {
    performance: "trial",
    window: 0,
    declarations: [{
      ...${JSON.stringify(takePerformance(0.1))},
      simulations: [${JSON.stringify(ballWindow(0))}],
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
  test("a nonzero start keeps exact film endpoints and refuses ambiguous contact materials", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const window = ballWindow(1);
      const input = takePerformance(window.end);
      const result = compiler.motion.author.prepare({ ...input, simulations: [window] });
      assert.ok(result.success);
      assert.equal(result.value.simulations[0]!.duration, 0.1);
      assert.ok(result.value.read({ filmSecond: window.end }).success);
      const policy = window.subjects.ball!;
      const material = policy.materials![0]!;
      const duplicate = compiler.motion.author.prepare({ ...input, simulations: [{
        ...window, subjects: { ball: { ...policy, materials: [material, { ...material, restitution: 1 }] } },
      }] });
      assert.ok(!duplicate.success && duplicate.errors[0]!.kind === "body");
      assert.equal(duplicate.value?.simulations.length, 0);
      assert.ok(duplicate.value?.read({ filmSecond: 0.5 }).success);
      const offGrid = compiler.motion.author.prepare({ ...input, simulations: [{ ...window, start: 1.01 }] });
      assert.ok(!offGrid.success && offGrid.errors[0]!.kind === "timing");
    } finally {
      compiler.close();
    }
  });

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
      assert.equal(manifest.protocol, "automovie/3/rigid/1");
      const header: Buffer = Buffer.from(manifest.protocol + manifest.identity, "utf8");
      assert.deepEqual(archive.subarray(0, header.length), header);
      assert.equal(manifest.duration, 0.1);
      assert.equal(manifest.rate, 30);
      assert.equal(manifest.bytes, archive.length);
      // The archive loads under the identity the manifest names.
      const compiler: AutoMovieCompiler = new AutoMovieCompiler();
      let playback: IAutoMoviePhysicalPlayback;
      try {
        const decoded: ReturnType<typeof compiler.motion.physics.decodeSimulation> =
          compiler.motion.physics.decodeSimulation(
            new Uint8Array(archive),
            manifest.identity,
            { maximumBytes: archive.length, maximumFrames: 4, maximumSegments: 1 },
          );
        assert(decoded.success);
        playback = decoded.value;
        assert.equal(compiler.motion.physics.decodeSimulation(
          archive, "sha256:" + "0".repeat(64),
          { maximumBytes: archive.length, maximumFrames: 4, maximumSegments: 1 },
        ).success, false);
      } finally {
        compiler.close();
      }
      assert.equal(playback.identity, manifest.identity);
      assert.equal(playback.rate, manifest.rate);
      assert.equal(playback.end, manifest.duration);
      assert.equal(playback.ownershipAt("ball", "root", 0), "dynamic");
      assert.equal(playback.contacts.length, 0);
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
      assert(result.value !== null && typeof result.value !== "string" && "frames" in result.value);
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
