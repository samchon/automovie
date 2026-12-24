import { AutoMovieCompiler, AutoMovieCompilerMotionLoading, type IAutoMovieCompilerStorage } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding, IAutoMovieCompilerStaging, IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { takePerformance } from "../test/takePerformance";
import type { IMotionArchive } from "./IMotionArchive";
import { createCompilerStorage } from "./createCompilerStorage";
import { loadMotionArchive } from "./loadMotionArchive";

test("only one host publishes against a given object generation", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "motion-store-"));
  try {
    const store: IAutoMovieCompilerStorage = createCompilerStorage(root);
    const address: string = "sha256:" + "a".repeat(64);
    const attempts: boolean[] = await Promise.all([1, 2].map(
      (byte: number): Promise<boolean> => createCompilerStorage(root).store({
        address, expected: null, bytes: new Uint8Array([byte]),
      }),
    ));
    assert.equal(attempts.filter(Boolean).length, 1);
    const saved: IAutoMovieCompilerStorage.IStored | null = await store.read(address);
    assert.ok(saved);
    assert.equal(saved.bytes[0], attempts[0] ? 1 : 2);
    assert.equal(await store.read(address + "b"), null);
    assert.equal(await store.store({
      address, expected: saved.generation, bytes: new Uint8Array([3]),
    }), true);
    assert.equal(await store.store({
      address, expected: saved.generation, bytes: saved.bytes,
    }), false);
    assert.equal((await store.read(address))?.bytes[0], 3);
  } finally {
    await rm(root, { recursive: true });
  }
});

test("a fresh compiler restores private bytes and publishes only the matching schedules", async (): Promise<void> => {
  const files: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  const storage: IAutoMovieCompilerStorage = {
    async read(address) { return files.get(address) ?? null; },
    async store(request) {
      assert.equal(request.expected, files.get(request.address)?.generation ?? null);
      files.set(request.address, {
        generation: "stored", bytes: request.bytes, size: request.bytes.length,
      });
      return true;
    },
  };
  const lines: string[] = [];
  async function load(seconds: number, sdk: string = "one"): Promise<IMotionArchive> {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      identity: () => ({
        compilerDigest: sdk, productionDigest: "input",
        runtime: process.version, platform: process.platform, architecture: process.arch,
      }),
    });
    try {
      return await loadMotionArchive({
        compiler, program: sdk, storage, entry: path.resolve("input.ts"), write: (line) => { lines.push(line); },
        bundle: "exports.default = " + JSON.stringify({
          declarations: [takePerformance(seconds)], performance: "trial",
          rates: [{ numerator: 24, denominator: 1 }],
        }),
      });
    } finally {
      compiler.close();
    }
  }
  const initial: IMotionArchive = await load(1);
  assert.equal(initial.cache, "miss");
  assert.equal((await load(1)).cache, "hit");
  const [address, saved] = [...files][0]!;
  assert.notDeepEqual(initial.bytes, saved.bytes);
  assert.ok(Array.isArray(AutoMovieCompiler.decode(initial.bytes)));
  assert.notEqual((await load(2)).key, initial.key);
  const foreign: IAutoMovieCompilerStorage.IStored = [...files][1]![1];
  assert.deepEqual(lines, []);
  assert.notDeepEqual(foreign.bytes, saved.bytes);
  for (const bytes of [
    foreign.bytes, saved.bytes.subarray(0, 0), saved.bytes.subarray(0, -1),
    ...[0, 32, 36, saved.size - 1].map((offset: number): Uint8Array => {
      const altered: Uint8Array = new Uint8Array(saved.bytes);
      altered[offset] = altered[offset]! ^ 1;
      return altered;
    }),
  ]) {
    files.set(address, { ...saved, bytes, size: bytes.length });
    const rebuilt: IMotionArchive = await load(1);
    assert.equal(rebuilt.cache, "miss");
    assert.deepEqual(rebuilt.bytes, initial.bytes);
    assert.match(lines.pop()!, /is damaged and is computed again/u);
    assert.deepEqual(lines, []);
  }
  assert.equal((await load(1, "two")).cache, "miss");
});

test("a hit prints the warnings of the first preparation again and compiles nothing", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "motion-warnings-"));
  const entry: string = path.join(root, "source.ts");
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(root);
  function warning(producer: string): IAutoMovieCompilerFinding<"range"> {
    return {
      producer, domain: "compiler", severity: "warning", kind: "range",
      segments: ["trial"], path: "$input.trial", value: 1,
      expected: "A complete performance", reason: producer + " warning",
      fix: "Review this performance.", sources: [], iterations: [],
    };
  }
  try {
    for (const stages of [[], ["record"], ["submit", "record"]]) {
      let payload: Buffer | undefined;
      for (const cache of ["miss", "hit"]) {
        const compiler: AutoMovieCompiler = new AutoMovieCompiler({
          identity: () => ({
            compilerDigest: "sdk", productionDigest: JSON.stringify(stages),
            runtime: process.version, platform: process.platform, architecture: process.arch,
          }),
        });
        try {
          const source: Parameters<typeof loadMotionArchive>[0]["compiler"] = {
            open(id: string) {
              assert.equal(cache, "miss");
              const session: AutoMovieCompiler = compiler.open(id);
              return {
                replace(nodes) {
                  const result: ReturnType<typeof session.replace> = session.replace(nodes);
                  return stages.includes("submit")
                    ? { ...result, warnings: [...(result.warnings ?? []), warning("submit")] }
                    : result;
                },
                staging: session.staging,
                motion: { query: {
                  record(...args) {
                    const result: ReturnType<typeof session.motion.query.record> = session.motion.query.record(...args);
                    return stages.includes("record")
                      ? { ...result, warnings: [...(result.warnings ?? []), warning("record")] }
                      : result;
                  },
                } },
              };
            },
          };
          const lines: string[] = [];
          const result: IMotionArchive = await loadMotionArchive({
            compiler: source, program: JSON.stringify(stages), storage, entry,
            bundle: "exports.default = " + JSON.stringify({
              declarations: [takePerformance(1)], performance: "trial",
              rates: [{ numerator: 24, denominator: 1 }],
            }),
            write: (line: string): void => { lines.push(line); },
          });
          assert.equal(result.cache, cache);
          payload ??= result.bytes;
          assert.deepEqual(result.bytes, payload);
          assert.deepEqual(lines, stages.map((stage: string): string => JSON.stringify(warning(stage))));
        } finally {
          compiler.close();
        }
      }
    }
  } finally {
    await rm(root, { recursive: true });
  }
});

/** No module here may ask for a compile. */
const NO_COMPILER: Parameters<typeof loadMotionArchive>[0]["compiler"] = {
  open: (): never => assert.fail("A plain value needs no compiler."),
};

test("any plain value is prepared once and comes back equal, and a value that is not plain is refused", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "motion-value-"));
  const runs: string = path.join(root, "runs.txt");
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(root);
  function load(value: string): Promise<IMotionArchive> {
    return loadMotionArchive({
      compiler: NO_COMPILER, program: "one", storage, entry: path.join(root, "table.ts"),
      bundle: `require("node:fs").appendFileSync(${JSON.stringify(runs)}, "x"); exports.default = ${value};`,
      write: (line: string): never => assert.fail(line),
    });
  }
  try {
    const table: string = "{ heights: Float64Array.of(0.1, -0, 1e300), names: new Map([['a', null]]) }";
    for (const cache of ["miss", "hit"]) {
      const result: IMotionArchive = await load(table);
      assert.equal(result.cache, cache);
      assert.equal(result.identity, null);
      assert.deepEqual(AutoMovieCompiler.decode(new Uint8Array(result.bytes)), {
        heights: Float64Array.of(0.1, -0, 1e300), names: new Map([["a", null]]),
      });
    }
    assert.equal(await readFile(runs, "utf8"), "x");
    for (const value of ["new Set()", "Symbol()", "() => 0", "new Date()"])
      await assert.rejects(load(`{ samples: [${value}] }`), TypeError);
  } finally {
    await rm(root, { recursive: true });
  }
});

test("a storage that fails costs a line and never the result", async (): Promise<void> => {
  async function load(storage: IAutoMovieCompilerStorage): Promise<readonly [IMotionArchive, string[]]> {
    const lines: string[] = [];
    return [await loadMotionArchive({
      compiler: NO_COMPILER, program: "one", storage, entry: path.resolve("table.ts"), bundle: "exports.default = [1, 2]",
      write: (line: string): void => { lines.push(line); },
    }), lines];
  }
  const failed: () => Promise<never> = () => Promise.reject(new Error("disk full"));
  const [unread, first] = await load({ read: failed, store: () => assert.fail("Nobody knows what it would replace.") });
  const [unstored, second] = await load({ read: () => Promise.resolve(null), store: failed });
  for (const [archive, lines] of [[unread, first], [unstored, second]] as const) {
    assert.equal(archive.cache, "miss");
    assert.deepEqual(AutoMovieCompiler.decode(new Uint8Array(archive.bytes)), [1, 2]);
    assert.equal(lines.length, 1);
    assert.match(lines[0]!, /disk full/u);
  }
});

/** What a staging did not reach. */
const MISSED: IAutoMovieCompilerFinding<"storage"> = {
  producer: "staging", domain: "compiler", severity: "error", kind: "storage",
  segments: ["flight"], path: "$input.flight", value: 1, expected: "The declared height",
  reason: "The ball does not reach it.", fix: "Give it more speed.", sources: [], iterations: [],
};

test("a staging is stored by its inputs, and the page loads its motion with the identity of the program", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "motion-staging-"));
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(root);
  const location = { file: "ball.ts", line: 1, column: 1 };
  /** A ball that leaves a height of 1 m and flies freely until `end`. */
  function fly(end: number): IAutoMovieStaging {
    return {
      type: "staging", id: "flight", location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "end" },
      bodies: [{
        id: "ball", location,
        rig: {
          type: "rig", id: "ball", location,
          links: [{
            id: "ball", solids: [],
            mass: { mass: 0.4, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: { x: 0, y: 0, z: 0 } },
          }],
        },
        start: {
          in: { type: "world" }, place: { position: { x: 3, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          velocity: { linear: { x: 0, y: 6, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        },
      }],
      statements: [{ type: "instant", id: "end", location, at: { type: "second", second: end } }],
    };
  }
  /** @param differs Makes the answer one that is not as declared, with or without a motion. */
  async function load(
    end: number,
    comment: string = "",
    lines: string[] = [],
    differs?: "drawn" | "empty",
  ): Promise<IMotionArchive> {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      identity: () => ({
        compilerDigest: "one", productionDigest: comment, runtime: "runtime", platform: "platform", architecture: "architecture",
      }),
    });
    const source: Parameters<typeof loadMotionArchive>[0]["compiler"] = {
      open(id: string) {
        const session: AutoMovieCompiler = compiler.open(id);
        return {
          replace: (nodes) => session.replace(nodes),
          motion: session.motion,
          staging: {
            async keep(...args) {
              const kept: Awaited<ReturnType<IAutoMovieCompilerStaging["keep"]>> = await session.staging.keep(...args);
              return differs === undefined
                ? kept
                : { success: false, value: differs === "drawn" ? kept.value : null, errors: [MISSED] };
            },
          },
        };
      },
    };
    try {
      return await loadMotionArchive({
        compiler: source, program: "one", storage, entry: path.join(root, "ball.ts"),
        write: (line: string): void => { lines.push(line); },
        bundle: `${comment}exports.default = ${JSON.stringify({ declarations: [fly(end)], staging: "flight" })}`,
      });
    } finally {
      compiler.close();
    }
  }
  try {
    const first: IMotionArchive = await load(2);
    assert.equal(first.cache, "miss");
    assert.equal(first.identity, "one");
    const loaded = AutoMovieCompilerMotionLoading.load({ bytes: new Uint8Array(first.bytes), identity: "one" });
    assert.ok(loaded.success);
    assert.deepEqual(loaded.value.motion.interval, { start: 0, end: 2 });
    assert.equal(AutoMovieCompilerMotionLoading.load({ bytes: new Uint8Array(first.bytes), identity: "two" }).success, false);
    // Another text of the module with the same declarations asks for nothing new.
    const second: IMotionArchive = await load(2, "/* edited */ ");
    assert.equal(second.cache, "hit");
    assert.deepEqual(second.bytes, first.bytes);
    const third: IMotionArchive = await load(3);
    assert.equal(third.cache, "miss");
    assert.notEqual(third.key, first.key);

    // A motion that is not all as declared is played and its finding is printed.
    const lines: string[] = [];
    const differing: IMotionArchive = await load(2, "", lines, "drawn");
    assert.deepEqual(differing.bytes, first.bytes);
    assert.ok(lines.includes(JSON.stringify(MISSED)));
    await assert.rejects(load(2, "", [], "empty"), { message: JSON.stringify([MISSED]) });
  } finally {
    await rm(root, { recursive: true });
  }
});
