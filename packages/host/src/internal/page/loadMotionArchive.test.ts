import { AutoMovieCompiler, AutoMovieCompilerMotionLoading, type IAutoMovieCompilerStorage } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding, IAutoMovieCompilerStaging, IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { mkdir, mkdtemp, readFile, readlink, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { test, vi } from "vitest";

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

/** No module here may ask for a compile. */
const NO_COMPILER: Parameters<typeof loadMotionArchive>[0]["load"] = (): never =>
  assert.fail("A plain value needs no compiler.");

test.each(["globSync", "readlinkSync"])("%s follows change and undo without publishing an unwitnessed answer", async (method) => {
  const root = await mkdtemp(path.join(tmpdir(), "motion-observation-"));
  const entry = path.join(root, "reader.ts");
  const link = path.join(root, "selected");
  const storage = createCompilerStorage(root);
  const stores = vi.spyOn(storage, "store");
  const bundle = method === "globSync"
    ? `exports.default = require("node:fs").globSync("*.txt", { cwd: ${JSON.stringify(root)} }).sort();`
    : `exports.default = require("node:fs").readlinkSync(${JSON.stringify(link)});`;
  try {
    for (const target of ["a", "b"]) await mkdir(path.join(root, target));
    let first: Buffer | undefined;
    for (const [index, target] of ["a", "b", "a"].entries()) {
      if (index) await unlink(link);
      await symlink(path.join(root, target), link, "junction");
      const file = path.join(root, "b.txt");
      if (index === 1) await writeFile(file, "b");
      if (index === 2) await unlink(file);
      const expected = method === "globSync" ? (index === 1 ? ["b.txt"] : []) : await readlink(link);
      for (let attempt = 0; attempt < 2; ++attempt) {
        const lines: string[] = [];
        const result = await loadMotionArchive({
          load: NO_COMPILER, entry, program: "one", storage, bundle,
          write: (line) => { lines.push(line); },
        });
        assert.equal(result.cache, "miss");
        assert.deepEqual(AutoMovieCompiler.decode(new Uint8Array(result.bytes)), expected);
        assert.deepEqual(lines, ["The external inputs of " + entry + " cannot be verified; the module is prepared again."]);
        first ??= Buffer.from(result.bytes);
        if (index === 1) assert.notDeepEqual(Buffer.from(result.bytes), first);
        else assert.deepEqual(Buffer.from(result.bytes), first);
      }
    }
    assert.equal(stores.mock.calls.length, 0);
  } finally {
    stores.mockRestore();
    await rm(root, { recursive: true, force: true });
  }
});

test("only the bytes of the same text and program come back", async (): Promise<void> => {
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
  function load(seconds: number, sdk: string = "one"): Promise<IMotionArchive> {
    return loadMotionArchive({
      load: NO_COMPILER, program: sdk, storage, entry: path.resolve("input.ts"),
      bundle: `exports.default = { seconds: [${seconds}] }`,
      write: (line) => { lines.push(line); },
    });
  }
  const initial: IMotionArchive = await load(1);
  assert.equal(initial.cache, "miss");
  assert.equal((await load(1)).cache, "hit");
  const [address, saved] = [...files][0]!;
  assert.notDeepEqual(initial.bytes, saved.bytes);
  assert.deepEqual(AutoMovieCompiler.decode(new Uint8Array(initial.bytes)), { seconds: [1] });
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

test("a hit prints the findings of the first preparation again and runs nothing", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "motion-warnings-"));
  const runs: string = path.join(root, "runs.txt");
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(root);
  try {
    const told: string[][] = [];
    for (const cache of ["miss", "hit"]) {
      const lines: string[] = [];
      const result: IMotionArchive = await loadMotionArchive({
        load: NO_COMPILER, program: "one", storage, entry: path.join(root, "source.ts"),
        bundle: `require("node:fs").appendFileSync(${JSON.stringify(runs)}, "x");
          globalThis.__automovieMotionProgress({ type: "findings", errors: [{
            kind: "parameter", severity: "error",
            path: "hand", reason: "too far", fix: "move closer"
          }] });
          exports.default = [1];`,
        write: (line: string): void => { lines.push(line); },
      });
      assert.equal(result.cache, cache);
      told.push(lines);
    }
    assert.ok(told[0]!.length > 0);
    assert.deepEqual(told[1], told[0]);
    assert.equal(await readFile(runs, "utf8"), "x");
  } finally {
    await rm(root, { recursive: true });
  }
});

test("any plain value is prepared once and comes back equal, and a value that is not plain is refused", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "motion-value-"));
  const runs: string = path.join(root, "runs.txt");
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(root);
  function load(value: string): Promise<IMotionArchive> {
    return loadMotionArchive({
      load: NO_COMPILER, program: "one", storage, entry: path.join(root, "table.ts"),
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
      load: NO_COMPILER, program: "one", storage, entry: path.resolve("table.ts"), bundle: "exports.default = [1, 2]",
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

test("the text of a bundle is digested once, and the compiler gets that digest", async (): Promise<void> => {
  const update = vi.spyOn(crypto.Hash.prototype, "update");
  const storage: IAutoMovieCompilerStorage = {
    read: () => Promise.resolve(null),
    store: () => assert.fail("The compiler never came."),
  };
  /** The digest that the compiler is asked with, and how often the bundle's text was digested. */
  async function ask(entry: string, name: string, program: string): Promise<readonly [string, number]> {
    const bundle: string = `/* ${name} */ exports.default = { declarations: [], staging: "flight" };`;
    let given: string | undefined;
    update.mockClear();
    await assert.rejects(loadMotionArchive({
      load: async (digest: string): Promise<never> => {
        given = digest;
        throw new Error("no compiler");
      },
      program, storage, entry: path.resolve(entry), bundle, write: (line: string): never => assert.fail(line),
    }), /no compiler/u);
    assert.ok(given !== undefined);
    return [given, update.mock.calls.filter(([data]: readonly unknown[]): boolean =>
      Buffer.from(data as Uint8Array).includes(`/* ${name} */`)).length];
  }
  try {
    const [first, times] = await ask("ball.ts", "ball", "one");
    assert.equal(times, 1);
    // The program is no part of it, the text and the entry are.
    assert.equal((await ask("ball.ts", "ball", "two"))[0], first);
    assert.notEqual((await ask("ball.ts", "bell", "one"))[0], first);
    assert.notEqual((await ask("bell.ts", "ball", "one"))[0], first);
  } finally {
    update.mockRestore();
  }
});

/** What a staging did not reach. */
const MISSED: IAutoMovieCompilerFinding<"storage"> = {
  producer: "staging", domain: "compiler", severity: "error", kind: "storage",
  segments: ["flight"], path: "$input.flight", value: 1, expected: "The declared height",
  reason: "The ball does not reach it.", fix: "Give it more speed.", sources: [], iterations: [],
};

test.each(["lost", "failed"])("a %s value write cannot certify old bytes against new external inputs", async (mode) => {
  const root = await mkdtemp(path.join(tmpdir(), "motion-atomic-"));
  const data = path.join(root, "value.json");
  const storage = createCompilerStorage(root);
  const warnings: string[] = [];
  const writes: string[] = [];
  let reject = false;
  const load = () => loadMotionArchive({
    load: NO_COMPILER, program: "one", entry: path.join(root, "entry.ts"),
    bundle: `exports.default = JSON.parse(require("node:fs").readFileSync(${JSON.stringify(data)}, "utf8"));`,
    storage: {
      read: storage.read,
      async store(request) {
        writes.push(request.address);
        if (reject && request.address.startsWith("prepared-value:")) {
          if (mode === "failed") throw new Error("disk full");
          return false;
        }
        return storage.store(request);
      },
    },
    write: (line) => warnings.push(line),
  });
  try {
    await writeFile(data, "1");
    const a = await load();
    assert.equal(a.cache, "miss");
    assert.equal(AutoMovieCompiler.decode(new Uint8Array(a.bytes)), 1);
    assert.equal(writes.length, 1);
    reject = true;
    await writeFile(data, "2");
    const b = await load();
    assert.equal(b.cache, "miss");
    assert.equal(AutoMovieCompiler.decode(new Uint8Array(b.bytes)), 2);
    reject = false;
    const retry = await load();
    assert.equal(retry.cache, "miss");
    assert.deepEqual(retry.bytes, b.bytes);
    assert.equal((await load()).cache, "hit");
    assert.equal(writes.length, 3);
    assert.equal(new Set(writes).size, 1);
    assert.equal(warnings.length, mode === "failed" ? 1 : 0);
    if (mode === "failed") assert.match(warnings[0]!, /disk full/u);
    await writeFile(data, "1");
    assert.deepEqual((await load()).bytes, a.bytes);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("binds external files read at runtime to the stored result, including linked retargets", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "motion-external-"));
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(root);
  const runs: string = path.join(root, "runs.txt");
  const firstDir: string = path.join(root, "first");
  const secondDir: string = path.join(root, "second");
  const link: string = path.join(root, "data");
  await mkdir(firstDir);
  await mkdir(secondDir);
  await (await import("node:fs/promises")).writeFile(path.join(firstDir, "value.json"), "1");
  await (await import("node:fs/promises")).writeFile(path.join(secondDir, "value.json"), "1");
  await (await import("node:fs")).promises.symlink(firstDir, link, "junction");
  const data: string = path.join(link, "value.json");
  const bundle: string = `require("node:fs").appendFileSync(${JSON.stringify(runs)}, "x");
    const fs = require("node:fs");
    exports.default = { value: JSON.parse(fs.readFileSync(${JSON.stringify(data)}, "utf8")) };`;
  const load = (): Promise<IMotionArchive> =>
    loadMotionArchive({
      load: NO_COMPILER, program: "one", storage,
      entry: path.join(root, "external.ts"), bundle,
      write: (line: string): never => assert.fail(line),
    });
  try {
    const first: IMotionArchive = await load();
    assert.equal(first.cache, "miss");
    assert.deepEqual(AutoMovieCompiler.decode(new Uint8Array(first.bytes)), { value: 1 });
    const second: IMotionArchive = await load();
    assert.equal(second.cache, "hit");
    assert.deepEqual(AutoMovieCompiler.decode(new Uint8Array(second.bytes)), { value: 1 });
    assert.equal(await readFile(runs, "utf8"), "x");
    await (await import("node:fs/promises")).writeFile(data, "2");
    const edited: IMotionArchive = await load();
    assert.equal(edited.cache, "miss");
    assert.deepEqual(AutoMovieCompiler.decode(new Uint8Array(edited.bytes)), { value: 2 });
    assert.equal(await readFile(runs, "utf8"), "xx");
    await (await import("node:fs/promises")).writeFile(data, "1");
    await (await import("node:fs/promises")).unlink(link);
    await (await import("node:fs")).promises.symlink(secondDir, link, "junction");
    const retargeted: IMotionArchive = await load();
    assert.equal(retargeted.cache, "miss");
    assert.deepEqual(AutoMovieCompiler.decode(new Uint8Array(retargeted.bytes)), { value: 1 });
    assert.equal(await readFile(runs, "utf8"), "xxx");
  } finally {
    await rm(root, { recursive: true });
  }
});

test("Reuse held page loads across equal edits and limit directive discovery", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "motion-staging-"));
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(root);
  /** A ball that leaves a height of 1 m and flies freely until `end`. */
  function fly(end: number): IAutoMovieStaging {
    return {
      type: "staging", id: "flight", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "end" },
      bodies: [{
        id: "ball",
        rig: {
          type: "rig", id: "ball",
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
      statements: [{ type: "instant", id: "end", at: { type: "second", second: end } }],
    };
  }
  const staged: Parameters<typeof loadMotionArchive>[0]["staged"] = new Map();
  let probes: number = 0;
  let starts: number = 0;
  /** @param differs Makes the answer one that is not as declared, with or without a motion. */
  async function load(
    end: number,
    comment: string = "",
    lines: string[] = [],
    differs?: "drawn" | "empty",
    held?: ReadonlyMap<string, IMotionArchive>,
  ): Promise<IMotionArchive> {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      identity: () => ({
        compilerDigest: "one", productionDigest: comment, runtime: "runtime", platform: "platform", architecture: "architecture",
      }),
    });
    const source: Awaited<ReturnType<Parameters<typeof loadMotionArchive>[0]["load"]>> = {
      program: "one",
      open(id: string) {
        const session: AutoMovieCompiler = compiler.open(id);
        return {
          replace: (nodes) => session.replace(nodes),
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
        load: async () => { ++starts; return source; }, program: "one", held, staged, entry: path.join(root, "ball.ts"),
        storage: {
          read: (address) => {
            if (address.startsWith("prepared-value:")) ++probes;
            return storage.read(address);
          },
          store: (request) => storage.store(request),
        },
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
    assert.equal(probes, 1);
    assert.deepEqual((await load(2)).bytes, first.bytes);
    assert.equal(probes, 1);
    const loaded = AutoMovieCompilerMotionLoading.load({ bytes: new Uint8Array(first.bytes), identity: "one" });
    assert.ok(loaded.success);
    assert.deepEqual(loaded.value.motion.interval, { start: 0, end: 2 });
    assert.equal(AutoMovieCompilerMotionLoading.load({ bytes: new Uint8Array(first.bytes), identity: "two" }).success, false);
    // Another text of the module with the same declarations asks for nothing new.
    const second: IMotionArchive = await load(2, "/* edited */ ");
    assert.equal(probes, 2);
    assert.equal(second.cache, "hit");
    assert.deepEqual(second.bytes, first.bytes);

    // A motion whose page file is still served is not written again.
    const held: ReadonlyMap<string, IMotionArchive> = new Map([[first.key, first]]);
    const told: string[] = [];
    const again: IMotionArchive = await load(2, "/* again */ ", told, undefined, held);
    assert.equal(again.bytes, first.bytes);
    assert.deepEqual([again.key, again.cache, again.identity], [first.key, "hit", "one"]);

    // The same text is answered from what is served, before the compiler loads, keeps or reports.
    const started: number = starts;
    const replayed: string[] = [];
    const same: IMotionArchive = await load(2, "/* again */ ", replayed, undefined, held);
    assert.equal(starts, started);
    assert.equal(same.bytes, first.bytes);
    assert.deepEqual(replayed, told);

    const third: IMotionArchive = await load(3, "", [], undefined, held);
    assert.equal(third.cache, "miss");
    assert.notEqual(third.key, first.key);

    // A motion that is not all as declared is played and its finding is printed.
    const lines: string[] = [];
    const differing: IMotionArchive = await load(2, "", lines, "drawn");
    assert.deepEqual(differing.bytes, first.bytes);
    assert.ok(lines.includes(JSON.stringify(MISSED)));
    const before = starts;
    for (const count of [8, 16])
      for (let i = 0; i < count; ++i) {
        const printed: string[] = [];
        const copy = await load(2, "", printed, "drawn", held);
        assert.equal(copy.bytes, first.bytes);
        assert.deepEqual(printed, lines);
      }
    assert.equal(starts, before);
    await assert.rejects(load(2, "", [], "empty"), { message: JSON.stringify([MISSED]) });
  } finally {
    await rm(root, { recursive: true });
  }
});
