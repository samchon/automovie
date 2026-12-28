import { AutoMovieCompilerMotionLayout, AutoMovieCompilerMotionLoading } from "@automovie/compiler";
import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import fsPromises, * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { writeStagedSimulation } from "./writeStagedSimulation";

/** A ball that leaves a height of 1 m upward and flies freely for some seconds. */
function fly(end: number): IAutoMovieStaging {
  return {
    type: "staging", id: "flight", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "end" },
    bodies: [{
      id: "ball",
      rig: {
        type: "rig", id: "ball",
        links: [{ id: "ball", solids: [], mass: { mass: 0.4, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: { x: 0, y: 0, z: 0 } } }],
      },
      start: {
        in: { type: "world" }, place: { position: { x: 3, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        velocity: { linear: { x: 0, y: 6, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
      },
    }],
    statements: [{ type: "instant", id: "end", at: { type: "second", second: end } }],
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

  test("writes the sound staging and records findings when an unrelated declaration is invalid", async () => {
    const duplicate: IAutoMovieStaging = { ...fly(1), id: "other" };
    await write(
      { input: { declarations: [duplicate, duplicate, fly(1)], staging: "flight" } },
      async (result, output) => {
        assert.ok(!result.success && typeof result.value === "string");
        assert.deepEqual(result.errors.map(({ kind }) => kind), ["duplicate"]);
        const manifest = JSON.parse(result.value) as {
          identity: string;
          bytes: number;
          findings: unknown[];
        };
        assert.equal(manifest.findings.length, result.errors.length);
        assert.equal((await fs.readFile(output)).length, manifest.bytes);
      },
    );
  });

  test("an interruption that waits behind the compilation keeps the prior archive and manifest", async () => {
    await write({}, async (first, output) => {
      assert.ok(first.success);
      const archive: Buffer = await fs.readFile(output);
      const controller: AbortController = new AbortController();
      const reason: Error = new Error("Interrupted by SIGINT.");
      await assert.rejects(
        writeStagedSimulation({
          input: {
            declarations: [fly(2)],
            // The compilation reads it and runs on; the signal gets its turn only after that.
            get staging(): string {
              setImmediate((): void => controller.abort(reason));
              return "flight";
            },
          },
          program: "one",
          maximumBytes: 1e9,
          output,
          signal: controller.signal,
        }),
        (error: unknown): boolean => error === reason,
      );
      assert.deepEqual(await fs.readFile(output), archive);
      assert.equal(await fs.readFile(`${output}.json`, "utf8"), first.value);
      assert.deepEqual(
        (await fs.readdir(path.dirname(output))).sort(),
        ["ball.amphys", "ball.amphys.json"],
      );
    });
  });

  test("restores the prior archive and cleans staging when publishing the manifest fails", async () => {
    const folder: string = await fs.realpath(
      await fs.mkdtemp(path.join(os.tmpdir(), "automovie-staged-physics-rollback-")),
    );
    const outDir: string = path.join(folder, "out");
    const output: string = path.join(outDir, "ball.amphys");
    try {
      const first = await writeStagedSimulation({
        input: { declarations: [fly(1)], staging: "flight" },
        program: "one",
        maximumBytes: 1e9,
        output,
      });
      assert.ok(first.success);
      const originalArchive: Buffer = await fs.readFile(output);

      // Turn the manifest path into a directory so renaming the new manifest fails.
      await fs.rm(`${output}.json`, { force: true });
      await fs.mkdir(`${output}.json`);

      await assert.rejects(
        writeStagedSimulation({
          input: { declarations: [fly(2)], staging: "flight" },
          program: "one",
          maximumBytes: 1e9,
          output,
        }),
      );
      assert.deepEqual(await fs.readFile(output), originalArchive);
      const entries: string[] = await fs.readdir(outDir);
      assert.equal(
        entries.some((name: string): boolean => name.startsWith(".physics-")),
        false,
      );
    } finally {
      await fs.rm(folder, { recursive: true, force: true });
    }
  });

  test("preserves the staging folder holding the previous archive when restore fails", async () => {
    const folder: string = await fs.realpath(
      await fs.mkdtemp(
        path.join(os.tmpdir(), "automovie-staged-physics-keep-prev-"),
      ),
    );
    const outDir: string = path.join(folder, "out");
    const output: string = path.join(outDir, "ball.amphys");
    try {
      const first = await writeStagedSimulation({
        input: { declarations: [fly(1)], staging: "flight" },
        program: "one",
        maximumBytes: 1e9,
        output,
      });
      assert.ok(first.success);
      const originalArchive: Buffer = await fs.readFile(output);

      const manifestError: Error = new Error("Simulated manifest rename failure");
      const restoreError: Error = new Error("Simulated restore failure");
      const rename = fsPromises.rename;
      const spy = vi.spyOn(fsPromises, "rename").mockImplementation(async (from, to) => {
        if (to === `${output}.json`) throw manifestError;
        if (String(from).endsWith(".previous") && to === output) throw restoreError;
        await rename(from, to);
      });
      syncBuiltinESMExports();
      let rejected: unknown;
      try {
        await writeStagedSimulation({
          input: { declarations: [fly(2)], staging: "flight" },
          program: "one",
          maximumBytes: 1e9,
          output,
        });
      } catch (error) {
        rejected = error;
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
      assert.ok(rejected instanceof AggregateError);
      assert.equal(rejected.cause, manifestError);
      assert.deepEqual(rejected.errors, [manifestError, restoreError]);
      await assert.rejects(fs.access(output), { code: "ENOENT" });
      const entries: string[] = await fs.readdir(outDir);
      const stagingName: string | undefined = entries.find((name) =>
        name.startsWith(".physics-"),
      );
      assert.ok(stagingName !== undefined);
      const preserved: Buffer = await fs.readFile(
        path.join(outDir, stagingName, "ball.amphys.previous"),
      );
      assert.deepEqual(preserved, originalArchive);
      // The publish lease is released even when staging is preserved.
      assert.equal(
        entries.some((name) => name.endsWith(".publish")),
        false,
      );
    } finally {
      await fs.rm(folder, { recursive: true, force: true });
    }
  });

  test("refuses invalid maximumBytes through the public facade", async () => {
    const folder: string = await fs.realpath(
      await fs.mkdtemp(path.join(os.tmpdir(), "automovie-physics-limit-")),
    );
    try {
      for (const maximumBytes of [0, -1, 1.5]) {
        await assert.rejects(
          AutoMovieHostPhysics.run(folder, {
            file: "sim.mjs",
            destination: "out/ball.amphys",
            maximumBytes,
          }),
          RangeError,
        );
      }
    } finally {
      await fs.rm(folder, { recursive: true, force: true });
    }
  });

  test("refuses a linked output parent directory", async () => {
    const folder: string = await fs.realpath(
      await fs.mkdtemp(path.join(os.tmpdir(), "automovie-physics-link-")),
    );
    const outside: string = path.join(folder, "outside");
    const production: string = path.join(folder, "production");
    const redirect: string = path.join(production, "redirect");
    try {
      await fs.mkdir(outside, { recursive: true });
      await fs.mkdir(production, { recursive: true });
      await fs.symlink(outside, redirect, "junction");
      try {
        await assert.rejects(
          writeStagedSimulation({
            input: { declarations: [fly(1)], staging: "flight" },
            program: "one",
            maximumBytes: 1e9,
            root: production,
            output: path.join(redirect, "ball.amphys"),
          }),
          /linked or is not a directory/u,
        );
        assert.deepEqual(await fs.readdir(outside), []);
      } finally {
        await fs.unlink(redirect);
      }
    } finally {
      await fs.rm(folder, { recursive: true, force: true });
    }
  });
});
