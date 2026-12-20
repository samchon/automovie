import { AutoMovieCompiler, type IAutoMovieCompilerStorage } from "@automovie/compiler";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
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
  async function load(seconds: number, sdk: string = "one"): Promise<IMotionArchive> {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      identity: () => ({
        compilerDigest: sdk, productionDigest: "input",
        runtime: process.version, platform: process.platform, architecture: process.arch,
      }),
    });
    try {
      return await loadMotionArchive(compiler, storage, path.resolve("input.ts"),
        "exports.default = " + JSON.stringify({
          declarations: [takePerformance(seconds)], performance: "trial",
          rates: [{ numerator: 24, denominator: 1 }],
        }));
    } finally {
      compiler.close();
    }
  }
  const initial: IMotionArchive = await load(1);
  assert.equal(initial.cache, "miss");
  assert.equal((await load(1)).cache, "hit");
  const [address, saved] = [...files][0]!;
  assert.notDeepEqual(initial.bytes, saved.bytes);
  assert.notEqual((await load(2)).key, initial.key);
  const foreign: IAutoMovieCompilerStorage.IStored = [...files.values()][1]!;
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
  }
  assert.equal((await load(1, "two")).cache, "miss");
});
