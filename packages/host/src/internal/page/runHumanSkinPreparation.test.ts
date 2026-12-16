import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import esbuild from "esbuild";

import type { IHumanSkinPreparationProps } from "./IHumanSkinPreparationProps";
import type { IHumanSkinPrepareOutcome } from "./IHumanSkinPrepareOutcome";
import { runHumanSkinPreparation } from "./runHumanSkinPreparation";

describe("runHumanSkinPreparation", () => {
  const fixture: string = path.join(
    __dirname,
    "..",
    "test",
    "skin",
    "prepareHumanSkinFixture.ts",
  );
  const omit: string = path.join(
    __dirname,
    "..",
    "test",
    "skin",
    "omitHumanSkinFixture.ts",
  );
  const workerFixture: string = path.join(
    __dirname,
    "..",
    "test",
    "skin",
    "prepareHumanSkinWorkerFixture.ts",
  );

  /** The archive bytes the fixture derives from one spec. */
  function expectedArchive(spec: unknown): Buffer {
    const identity: string = `sha256:${createHash("sha256")
      .update(JSON.stringify(spec ?? null))
      .digest("hex")}`;
    return Buffer.concat([
      Buffer.from(identity, "utf8"),
      createHash("sha256").update(identity, "utf8").digest(),
    ]);
  }

  function expectedIdentity(spec: unknown): string {
    return `sha256:${createHash("sha256")
      .update(JSON.stringify(spec ?? null))
      .digest("hex")}`;
  }

  function withRoot(
    run: (root: string, output: string) => Promise<void>,
  ): Promise<void> {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-skin-prepare-"),
    );
    fs.mkdirSync(path.join(root, "staging"), { recursive: true });
    return run(root, path.join(root, "staging", "staged-archive")).finally(() =>
      fs.rmSync(root, { recursive: true, force: true }),
    );
  }

  test("prepares in a child process, writes the archive, reports its identity and forwards stderr", async () => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const spec = { subject: "hero", resolution: 2 };
      const forwarded: string[] = [];
      const outcome: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root,
        entry: fixture,
        spec,
        output,
        esbuild,
        timeoutMs: 60_000,
        stderr: (chunk: string): void => {
          forwarded.push(chunk);
        },
      });
      assert.deepEqual(outcome, {
        success: true,
        identity: expectedIdentity(spec),
        bytes: expectedArchive(spec).byteLength,
      });
      assert.deepEqual(fs.readFileSync(output), expectedArchive(spec));
      assert.ok(
        forwarded.join("").includes("human.skin.stage fixture prepare"),
        `the child's stderr reached the CLI: ${forwarded.join("")}`,
      );
      // The scratch bundle is removed when the run settles.
      assert.deepEqual(fs.readdirSync(path.join(root, "staging")), [
        "staged-archive",
      ]);
    });
  });

  test("two independent preparations of one spec produce bit-identical archives", async () => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const second: string = path.join(root, "staging", "second-archive");
      const spec = { subject: "hero", resolution: 2 };
      const first: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root,
        entry: fixture,
        spec,
        output,
        esbuild,
        timeoutMs: 60_000,
        stderr: (): void => undefined,
      });
      const again: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root,
        entry: fixture,
        spec,
        output: second,
        esbuild,
        timeoutMs: 60_000,
        stderr: (): void => undefined,
      });
      assert.equal(first.success, true);
      assert.equal(again.success, true);
      assert.deepEqual(fs.readFileSync(second), fs.readFileSync(output));
    });
  });

  test("a failing preparation reports a run failure and writes nothing", async () => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const outcome: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root,
        entry: fixture,
        spec: { mode: "fail" },
        output,
        esbuild,
        timeoutMs: 60_000,
        stderr: (): void => undefined,
      });
      assert.equal(outcome.success, false);
      if (outcome.success) return;
      assert.equal(outcome.type, "run");
      assert.match(outcome.message, /exited with 1/u);
      assert.equal(fs.existsSync(output), false);
    });
  });

  test("shutdown interrupts a live child and removes its bundle before settling", async (): Promise<void> => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const controller: AbortController = new AbortController();
      const bundleCache: Map<string, string> = new Map([
        [`${root}\0${fixture}`, 'console.error("started"); setInterval(() => {}, 60000);'],
      ]);
      const input: IHumanSkinPreparationProps = {
        root, output, bundleCache, entry: fixture, spec: null, esbuild,
        signal: controller.signal,
        timeoutMs: 2_000,
        stderr: (message: string): void => {
          if (message.includes("started")) controller.abort();
        },
      };
      const outcome: IHumanSkinPrepareOutcome = await runHumanSkinPreparation(input);
      assert.ok(controller.signal.aborted);
      assert.ok(!outcome.success);
      assert.match(outcome.message, /abort/u);
      assert.deepEqual(fs.readdirSync(path.dirname(output)), []);
    });
  });

  test("a stalled preparation is killed when its budget expires", async () => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const outcome: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root,
        entry: fixture,
        spec: { mode: "stall" },
        output,
        esbuild,
        timeoutMs: 500,
        stderr: (): void => undefined,
      });
      assert.equal(outcome.success, false);
      if (outcome.success) return;
      assert.equal(outcome.type, "run");
      assert.match(outcome.message, /budget of 500 ms expired/u);
      assert.equal(fs.existsSync(output), false);
    });
  });

  test("an entry without a prepare export is a build failure", async () => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const outcome: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root,
        entry: omit,
        spec: null,
        output,
        esbuild,
        timeoutMs: 60_000,
        stderr: (): void => undefined,
      });
      assert.equal(outcome.success, false);
      if (outcome.success) return;
      assert.equal(outcome.type, "build");
      assert.match(outcome.message, /No matching export/u);
      assert.equal(fs.existsSync(output), false);
    });
  });

  test("resolves bare relative entry paths against root before bundling", async () => {
    await withRoot(async (_root: string, output: string): Promise<void> => {
      const packageRoot: string = path.resolve(__dirname, "..", "..", "..");
      const relativeEntry: string = path
        .relative(packageRoot, fixture)
        .split(path.sep)
        .join("/");
      assert.equal(relativeEntry.startsWith("."), false);
      const spec = { subject: "relative-entry", resolution: 1 };
      const outcome: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root: packageRoot,
        entry: relativeEntry,
        spec,
        output,
        esbuild,
        timeoutMs: 60_000,
        stderr: (): void => undefined,
      });
      assert.deepEqual(outcome, {
        success: true,
        identity: expectedIdentity(spec),
        bytes: expectedArchive(spec).byteLength,
      });
      assert.deepEqual(fs.readFileSync(output), expectedArchive(spec));
    });
  });

  test("worker-capable entries produce bit-identical archives across 0, 1 and 2 workers", async () => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const spec = { subject: "worker-parity", samples: 12 };
      const one: string = path.join(root, "staging", "one-worker");
      const two: string = path.join(root, "staging", "two-workers");
      const syncOutcome: IHumanSkinPrepareOutcome =
        await runHumanSkinPreparation({
          root,
          entry: workerFixture,
          spec,
          output,
          esbuild,
          timeoutMs: 60_000,
          workers: 0,
          stderr: (): void => undefined,
        });
      const oneOutcome: IHumanSkinPrepareOutcome =
        await runHumanSkinPreparation({
          root,
          entry: workerFixture,
          spec,
          output: one,
          esbuild,
          timeoutMs: 60_000,
          workers: 1,
          stderr: (): void => undefined,
        });
      const twoOutcome: IHumanSkinPrepareOutcome =
        await runHumanSkinPreparation({
          root,
          entry: workerFixture,
          spec,
          output: two,
          esbuild,
          timeoutMs: 60_000,
          workers: 2,
          stderr: (): void => undefined,
        });
      assert.equal(syncOutcome.success, true);
      assert.deepEqual(oneOutcome, syncOutcome);
      assert.deepEqual(twoOutcome, syncOutcome);
      const baseline: Buffer = fs.readFileSync(output);
      assert.deepEqual(fs.readFileSync(one), baseline);
      assert.deepEqual(fs.readFileSync(two), baseline);
    });
  });

  test("reuses a host-owned compiled bundle across preparations without re-running esbuild", async () => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const second: string = path.join(root, "staging", "cached-second");
      const bundleCache: Map<string, string> = new Map();
      let buildCalls: number = 0;
      const countingEsbuild: typeof esbuild = {
        ...esbuild,
        build: ((options: esbuild.BuildOptions) => {
          ++buildCalls;
          return esbuild.build(options);
        }) as typeof esbuild.build,
      };
      const specA = { subject: "cache-a", resolution: 1 };
      const specB = { subject: "cache-b", resolution: 2 };
      const first: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root,
        entry: fixture,
        spec: specA,
        output,
        esbuild: countingEsbuild,
        timeoutMs: 60_000,
        bundleCache,
        stderr: (): void => undefined,
      });
      const again: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root,
        entry: fixture,
        spec: specB,
        output: second,
        esbuild: countingEsbuild,
        timeoutMs: 60_000,
        bundleCache,
        stderr: (): void => undefined,
      });
      assert.equal(buildCalls, 1);
      assert.equal(first.success, true);
      assert.equal(again.success, true);
      assert.deepEqual(fs.readFileSync(output), expectedArchive(specA));
      assert.deepEqual(fs.readFileSync(second), expectedArchive(specB));
    });
  });

  test("normalizes relative and absolute roots to the same bundleCache entry", async () => {
    await withRoot(async (_root: string, output: string): Promise<void> => {
      const second: string = path.join(path.dirname(output), "norm-second");
      const packageRoot: string = path.resolve(__dirname, "..", "..", "..");
      const relativePackageRoot: string = path.relative(
        process.cwd(),
        packageRoot,
      );
      const relativeEntry: string = path
        .relative(packageRoot, fixture)
        .split(path.sep)
        .join("/");
      const bundleCache: Map<string, string> = new Map();
      let buildCalls: number = 0;
      const countingEsbuild: typeof esbuild = {
        ...esbuild,
        build: ((options: esbuild.BuildOptions) => {
          ++buildCalls;
          return esbuild.build(options);
        }) as typeof esbuild.build,
      };
      const specA = { subject: "norm-a", resolution: 1 };
      const specB = { subject: "norm-b", resolution: 2 };
      const first: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root: relativePackageRoot,
        entry: relativeEntry,
        spec: specA,
        output,
        esbuild: countingEsbuild,
        timeoutMs: 60_000,
        bundleCache,
        stderr: (): void => undefined,
      });
      const again: IHumanSkinPrepareOutcome = await runHumanSkinPreparation({
        root: packageRoot,
        entry: fixture,
        spec: specB,
        output: second,
        esbuild: countingEsbuild,
        timeoutMs: 60_000,
        bundleCache,
        stderr: (): void => undefined,
      });
      assert.equal(buildCalls, 1);
      assert.equal(first.success, true);
      assert.equal(again.success, true);
      assert.deepEqual(fs.readFileSync(output), expectedArchive(specA));
      assert.deepEqual(fs.readFileSync(second), expectedArchive(specB));
    });
  });

  test("forwards opt-in worker.profile telemetry and bounds requested worker counts through runHumanSkinChild", async (): Promise<void> => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const previousProfileEnv: string | undefined =
        process.env.AUTOMOVIE_HUMAN_WORKER_PROFILE;
      const previousWorkersEnv: string | undefined =
        process.env.AUTOMOVIE_HUMAN_WORKERS;
      process.env.AUTOMOVIE_HUMAN_WORKER_PROFILE = "1";
      delete process.env.AUTOMOVIE_HUMAN_WORKERS;
      try {
        const stderrChunks: string[] = [];
        const outcome: IHumanSkinPrepareOutcome = await runHumanSkinPreparation(
          {
            root,
            entry: workerFixture,
            spec: { subject: "worker-profile", samples: 10, grid: {} },
            output,
            esbuild,
            timeoutMs: 60_000,
            workers: 2,
            stderr: (chunk: string): void => {
              stderrChunks.push(chunk);
            },
          },
        );
        assert.equal(outcome.success, true);
        const stageLines: string[] = stderrChunks
          .join("")
          .split(/\r?\n/u)
          .filter((line: string): boolean =>
            line.startsWith("human.skin.stage "),
          );
        const workerStage: Record<string, unknown> | undefined = stageLines
          .map(
            (line: string): Record<string, unknown> =>
              JSON.parse(line.slice("human.skin.stage ".length)) as Record<
                string,
                unknown
              >,
          )
          .find(
            (entry: Record<string, unknown>): boolean =>
              entry.phase === "worker.profile",
          );
        assert.ok(
          workerStage !== undefined,
          "expected worker.profile telemetry line on child stderr",
        );
        const profile: Record<string, unknown> = workerStage.profile as Record<
          string,
          unknown
        >;
        assert.equal(profile.workerCount, 2);
        assert.equal(profile.deferReady, true);
        assert.equal(Array.isArray(profile.perWorker), true);
        assert.equal((profile.perWorker as unknown[]).length, 2);

        // Fractional worker counts floor identically to resolveContactWorkerCount.
        const flooredChunks: string[] = [];
        const flooredOutput: string = path.join(
          root,
          "staging",
          "floored-archive",
        );
        const flooredOutcome: IHumanSkinPrepareOutcome =
          await runHumanSkinPreparation({
            root,
            entry: workerFixture,
            spec: { subject: "floored-workers", samples: 4 },
            output: flooredOutput,
            esbuild,
            timeoutMs: 60_000,
            workers: 1.7,
            stderr: (chunk: string): void => {
              flooredChunks.push(chunk);
            },
          });
        assert.equal(flooredOutcome.success, true);
        const flooredStage: Record<string, unknown> | undefined = flooredChunks
          .join("")
          .split(/\r?\n/u)
          .filter((line: string): boolean =>
            line.startsWith("human.skin.stage "),
          )
          .map(
            (line: string): Record<string, unknown> =>
              JSON.parse(line.slice("human.skin.stage ".length)) as Record<
                string,
                unknown
              >,
          )
          .find(
            (entry: Record<string, unknown>): boolean =>
              entry.phase === "worker.profile",
          );
        assert.ok(flooredStage !== undefined);
        assert.equal(
          (flooredStage.profile as Record<string, unknown>).workerCount,
          1,
        );

        // contact: false forces 0 workers on auto-resolution.
        const noContactChunks: string[] = [];
        const noContactOutput: string = path.join(
          root,
          "staging",
          "no-contact-archive",
        );
        const noContactOutcome: IHumanSkinPrepareOutcome =
          await runHumanSkinPreparation({
            root,
            entry: workerFixture,
            spec: { subject: "no-contact", samples: 4, contact: false },
            output: noContactOutput,
            esbuild,
            timeoutMs: 60_000,
            stderr: (chunk: string): void => {
              noContactChunks.push(chunk);
            },
          });
        assert.equal(noContactOutcome.success, true);
        const noContactStage: Record<string, unknown> | undefined =
          noContactChunks
            .join("")
            .split(/\r?\n/u)
            .filter((line: string): boolean =>
              line.startsWith("human.skin.stage "),
            )
            .map(
              (line: string): Record<string, unknown> =>
                JSON.parse(line.slice("human.skin.stage ".length)) as Record<
                  string,
                  unknown
                >,
            )
            .find(
              (entry: Record<string, unknown>): boolean =>
                entry.phase === "worker.profile",
            );
        assert.ok(noContactStage !== undefined);
        assert.equal(
          (noContactStage.profile as Record<string, unknown>).workerCount,
          0,
        );
      } finally {
        if (previousProfileEnv === undefined)
          delete process.env.AUTOMOVIE_HUMAN_WORKER_PROFILE;
        else process.env.AUTOMOVIE_HUMAN_WORKER_PROFILE = previousProfileEnv;
        if (previousWorkersEnv === undefined)
          delete process.env.AUTOMOVIE_HUMAN_WORKERS;
        else process.env.AUTOMOVIE_HUMAN_WORKERS = previousWorkersEnv;
      }
    });
  });

  test("forwards multi-chunk large stage JSON intact and settles cleanly on truncated child telemetry", async (): Promise<void> => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const telemetryEntry: string = path.join(root, "telemetryEntry.ts");
      const digestHex: string = "a".repeat(64);
      fs.writeFileSync(
        telemetryEntry,
        [
          `export function prepareHumanSkinArchive(spec: unknown): { identity: string; archive: Uint8Array } {`,
          `  const mode: string = (spec as { mode?: string }).mode ?? "large";`,
          `  if (mode === "truncated") {`,
          `    process.stderr.write('human.skin.stage {"phase":"realization.profile","partial":true');`,
          `    throw new Error("aborted mid-telemetry");`,
          `  }`,
          `  const payload: { phase: string; entries: string[] } = {`,
          `    phase: "realization.profile",`,
          `    entries: Array.from({ length: 1200 }, (_: unknown, i: number): string => "family-" + String(i) + "-" + "x".repeat(80)),`,
          `  };`,
          `  process.stderr.write("human.skin.stage " + JSON.stringify(payload) + "\\n");`,
          `  return { identity: "sha256:${digestHex}", archive: new Uint8Array(48) };`,
          `}`,
        ].join("\n"),
      );

      const largeChunks: string[] = [];
      const largeOutcome: IHumanSkinPrepareOutcome =
        await runHumanSkinPreparation({
          root,
          entry: telemetryEntry,
          spec: { mode: "large" },
          output,
          esbuild,
          timeoutMs: 60_000,
          stderr: (chunk: string): void => {
            largeChunks.push(chunk);
          },
        });
      assert.equal(largeOutcome.success, true);
      const largeJoined: string = largeChunks.join("");
      const largeLine: string | undefined = largeJoined
        .split(/\r?\n/u)
        .find((line: string): boolean => line.startsWith("human.skin.stage "));
      assert.ok(largeLine !== undefined);
      assert.ok(largeLine.length > 96 * 1024);
      const decodedLarge: { phase: string; entries: string[] } = JSON.parse(
        largeLine.slice("human.skin.stage ".length),
      ) as { phase: string; entries: string[] };
      assert.equal(decodedLarge.phase, "realization.profile");
      assert.equal(decodedLarge.entries.length, 1200);

      const truncatedChunks: string[] = [];
      const truncatedOutput: string = path.join(
        root,
        "staging",
        "truncated-archive",
      );
      const truncatedOutcome: IHumanSkinPrepareOutcome =
        await runHumanSkinPreparation({
          root,
          entry: telemetryEntry,
          spec: { mode: "truncated" },
          output: truncatedOutput,
          esbuild,
          timeoutMs: 60_000,
          stderr: (chunk: string): void => {
            truncatedChunks.push(chunk);
          },
        });
      assert.equal(truncatedOutcome.success, false);
      if (!truncatedOutcome.success) {
        assert.equal(truncatedOutcome.type, "run");
        assert.match(truncatedOutcome.message, /exited with 1/u);
      }
      assert.equal(
        truncatedChunks
          .join("")
          .includes(
            'human.skin.stage {"phase":"realization.profile","partial":true',
          ),
        true,
      );
      assert.equal(fs.existsSync(truncatedOutput), false);
    });
  });
});
