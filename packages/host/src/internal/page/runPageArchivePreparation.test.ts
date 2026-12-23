import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import esbuild from "esbuild";

import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import type { IPageArchivePreparationProps } from "./IPageArchivePreparationProps";
import { HUMAN_SKIN_PRODUCER } from "./HUMAN_SKIN_PRODUCER";
import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import { runPageArchivePreparation } from "./runPageArchivePreparation";

describe("runPageArchivePreparation", () => {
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

  /** The archive bytes the fixture derives from one spec. */
  function expectedArchive(spec: unknown): Buffer {
    return createSkinArchiveFixture(expectedIdentity(spec));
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
      const outcome: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
      const first: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
        root,
        entry: fixture,
        spec,
        output,
        esbuild,
        timeoutMs: 60_000,
        stderr: (): void => undefined,
      });
      const again: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
      const outcome: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
      assert.equal(outcome.message, "preparation exited with 1: fixture preparation failed");
      assert.equal(fs.existsSync(output), false);
    });
  });

  test("shutdown interrupts a live child and removes its bundle before settling", async (): Promise<void> => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const controller: AbortController = new AbortController();
      const bundleCache: Map<string, string> = new Map([
        [`${root}\0${HUMAN_SKIN_PRODUCER.prepares}\0${fixture}`, 'console.error("started"); setInterval(() => {}, 60000);'],
      ]);
      const input: IPageArchivePreparationProps = {
        root, output, bundleCache, prepares: HUMAN_SKIN_PRODUCER.prepares, entry: fixture, spec: null, esbuild,
        signal: controller.signal,
        timeoutMs: 2_000,
        stderr: (message: string): void => {
          if (message.includes("started")) controller.abort();
        },
      };
      const outcome: IPageArchiveOutcome = await runPageArchivePreparation(input);
      assert.ok(controller.signal.aborted);
      assert.ok(!outcome.success);
      assert.match(outcome.message, /abort/u);
      assert.deepEqual(fs.readdirSync(path.dirname(output)), []);
    });
  });

  test("a stalled preparation is killed when its budget expires", async () => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const outcome: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
      const outcome: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
      const outcome: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
      const first: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
        root,
        entry: fixture,
        spec: specA,
        output,
        esbuild: countingEsbuild,
        timeoutMs: 60_000,
        bundleCache,
        stderr: (): void => undefined,
      });
      const again: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
      const first: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
        root: relativePackageRoot,
        entry: relativeEntry,
        spec: specA,
        output,
        esbuild: countingEsbuild,
        timeoutMs: 60_000,
        bundleCache,
        stderr: (): void => undefined,
      });
      const again: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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

  test("divides an entry's work among threads of the child", async (): Promise<void> => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const entry: string = path.join(root, "divided.ts");
      fs.writeFileSync(
        entry,
        [
          `import { threadId } from "node:worker_threads";`,
          `export const divided = {`,
          `  scale: (factor: number) => (item: number): number[] => {`,
          `    for (const end = performance.now() + 5; performance.now() < end; );`,
          `    return [threadId, factor * item];`,
          `  },`,
          `};`,
          `export function prepareHumanSkinArchive(spec: { items: number }, host: any): object {`,
          `  const run = host.divide("scale", 3);`,
          `  const items = Array.from({ length: spec.items }, (_: unknown, i: number): number => i);`,
          `  const by = new Set<number>();`,
          `  for (let round = 0; round < 100 && by.size < 2; ++round)`,
          `    run(items).forEach(([thread, value]: number[], i: number): void => {`,
          `      if (value !== 3 * i) throw new Error("wrong answer");`,
          `      by.add(thread);`,
          `    });`,
          `  return { identity: "sha256:" + "b".repeat(64), archive: new Uint8Array(by.size) };`,
          `}`,
        ].join("\n"),
      );
      const outcome: IPageArchiveOutcome = await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
        root,
        entry,
        spec: { items: 12 },
        output,
        esbuild,
        timeoutMs: 60_000,
        stderr: (): void => undefined,
      });
      assert.equal(outcome.success, true, JSON.stringify(outcome));
      // Two threads or more worked where the machine has room for them.
      assert.equal(fs.statSync(output).size >= 2, os.availableParallelism() >= 4);
    });
  });

  test("runs again only the stages whose code or input changed", async (): Promise<void> => {
    await withRoot(async (root: string, output: string): Promise<void> => {
      const put = (name: string, lines: readonly string[]): void => fs.writeFileSync(path.join(root, name), lines.join("\n"));
      put("package.json", ['{ "name": "staged", "sideEffects": false }']);
      put("measure.ts", ["export const measure = (sum: number): number => sum + 1;"]);
      put("fold.ts", ["export const fold = (sum: number): number => 2 * sum;"]);
      put("parts.ts", ['export * from "./measure";', 'export * from "./fold";']);
      put("prepare.stages.ts", [
        'import { fold, measure } from "./parts";',
        "export const measured = ({ size }: { size: number }): number => measure(size);",
        "export const folded = ({ size }: { size: number }): number => fold(size);",
      ]);
      put("prepare.ts", [
        'import { folded, measured } from "./prepare.stages";',
        "export function prepareStages(spec: { size: number; bend: number }, host: any): object {",
        "  const ran: string[] = [];",
        "  const run = (name: string, stage: (input: any) => number, size: number): number =>",
        "    host.keep(name, (input: any): number => { ran.push(name); return stage(input); }, { size });",
        '  const size: number = run("measured", measured, spec.size);',
        '  const value: number = run("folded", folded, size + spec.bend);',
        '  return { identity: "sha256:" + "c".repeat(64), archive: new TextEncoder().encode([...ran, value].join()) };',
        "}",
      ]);
      const prepare = async (spec: { size: number; bend: number }): Promise<string> => {
        const outcome: IPageArchiveOutcome = await runPageArchivePreparation({
          root, entry: path.join(root, "prepare.ts"), prepares: "prepareStages", spec, output, esbuild, timeoutMs: 60_000,
          stages: path.join(root, "stages"),
          stderr: (): void => undefined,
        });
        assert.equal(outcome.success, true, JSON.stringify(outcome));
        return fs.readFileSync(output, "utf8");
      };
      assert.equal(await prepare({ size: 1, bend: 0 }), "measured,folded,4");
      assert.equal(await prepare({ size: 1, bend: 0 }), "4");
      assert.equal(await prepare({ size: 1, bend: 1 }), "folded,6");
      put("fold.ts", ["// Another law.", "export const fold = (sum: number): number => 3 * sum;"]);
      assert.equal(await prepare({ size: 1, bend: 1 }), "folded,9");
      put("measure.ts", ["// The same law in other words.", "export const measure = (sum: number): number =>", "  sum + 1;"]);
      assert.equal(await prepare({ size: 1, bend: 1 }), "9");
      put("measure.ts", ["export const measure = (sum: number): number => sum + 2;"]);
      assert.equal(await prepare({ size: 1, bend: 1 }), "measured,folded,12");
      put("fold.ts", ['export const fold = (_sum: number): number => { throw new Error("no fold"); };']);
      await assert.rejects(prepare({ size: 1, bend: 1 }), /exited with 1: in folded: no fold/u);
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
      const largeOutcome: IPageArchiveOutcome =
        await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
      const truncatedOutcome: IPageArchiveOutcome =
        await runPageArchivePreparation({
        prepares: HUMAN_SKIN_PRODUCER.prepares,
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
