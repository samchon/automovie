import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "./index";
import { createStorage } from "./internal/test/createStorage";

test("shared jobs honor each verifier and keep caller and store bytes private", async (): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const storage: ReturnType<typeof createStorage> = createStorage();
  const source: Uint8Array = Uint8Array.of(8, 12, 19);
  let runs: number = 0;
  let checks: number = 0;
  const job: IAutoMovieCompilerJobRequest = {
    name: "sample", identity: "source", sdkIdentity: "build", maximumBytes: 1, storage,
    async run(): Promise<IAutoMovieCompilerJobRequest.IResult> {
      ++runs;
      return { identity: "source", bytes: source.subarray(1, 2) };
    },
    verify(bytes: Uint8Array): null {
      ++checks;
      assert.deepEqual([...bytes], [12]);
      bytes.fill(42);
      return null;
    },
  };
  const [first, same, rejected] = await Promise.all([
    compiler.runJob(job),
    compiler.runJob(job),
    compiler.runJob({ ...job, verify: async (): Promise<string> => "Wrong format." }),
  ]);
  assert.ok(first.success && same.success && !rejected.success);
  assert.deepEqual(rejected.errors.map(({ kind, reason }) => [kind, reason]), [["result", "Wrong format."]]);
  assert.equal(runs, 1);
  assert.equal(checks, 1);
  first.value.bytes.fill(33);
  assert.deepEqual([...same.value.bytes], [12]);
  assert.deepEqual([...(await compiler.runJob(job)).value!.bytes], [12]);
  assert.deepEqual([...source], [8, 12, 19]);
  assert.deepEqual([...storage.objects.values()].map(({ bytes }) => [...bytes]), [[12]]);
  assert.deepEqual(storage.calls, ["read", "store", "read"]);
  assert.deepEqual([runs, checks], [1, 2]);
});

test("shared jobs honor a forced replacement across a disagreeing verifier", async (): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const storage: ReturnType<typeof createStorage> = createStorage();
  let runs: number = 0;
  const forced: IAutoMovieCompilerJobRequest = {
    name: "export", identity: "source", sdkIdentity: "build", maximumBytes: 1, storage, replace: true,
    run: async () => ({ identity: "source", bytes: Uint8Array.of(++runs) }),
    verify: () => null,
  };
  const [first, refused, last] = await Promise.all([
    compiler.runJob(forced),
    compiler.runJob({ ...forced, replace: false, verify: () => "Different format." }),
    compiler.runJob(forced),
  ]);
  assert.ok(first.success && !refused.success && last.success);
  assert.deepEqual(refused.errors.map(({ kind }) => kind), ["result"]);
  assert.deepEqual([first.value.bytes[0], last.value.bytes[0]], [1, 1]);
  assert.equal(runs, 1);
  assert.deepEqual(storage.calls, ["read", "store"]);
});

test("a shared stored result rejected by another verifier is rebuilt once for that caller", async (): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const storage: ReturnType<typeof createStorage> = createStorage();
  let runs: number = 0;
  const job: IAutoMovieCompilerJobRequest = {
    name: "image", identity: "capture", sdkIdentity: "v1", maximumBytes: 1, storage,
    run: async () => ({ identity: "capture", bytes: Uint8Array.of(++runs) }),
    verify: () => null,
  };
  assert.ok((await compiler.runJob(job)).success);
  const strict: IAutoMovieCompilerJobRequest = {
    ...job,
    verify: (bytes: Uint8Array): string | null => bytes[0] === 1 ? "Incomplete." : null,
  };
  const [cached, rebuilt, repeated] = await Promise.all([
    compiler.runJob(job), compiler.runJob(strict), compiler.runJob(strict),
  ]);
  assert.ok(cached.success && rebuilt.success && repeated.success);
  assert.deepEqual([cached, rebuilt, repeated].map(({ value }) => value?.bytes[0]), [1, 2, 2]);
  assert.equal(runs, 2);
  assert.deepEqual(storage.calls, ["read", "store", "read", "store"]);
});

test("a joined verifier sees the session close and an oversized result skips verification", async (): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const storage: ReturnType<typeof createStorage> = createStorage();
  let calls: number = 0;
  const job: IAutoMovieCompilerJobRequest = {
    name: "stream", identity: "input", sdkIdentity: "v1", maximumBytes: 2, storage,
    run: async () => ({ identity: "input", bytes: Uint8Array.of(3, 4) }),
    verify: () => { ++calls; return null; },
  };
  const excess = await compiler.runJob({ ...job, maximumBytes: 1 });
  assert.ok(!excess.success);
  assert.deepEqual(excess.errors.map(({ kind }) => kind), ["result"]);
  assert.equal(calls, 0);
  const [accepted, stale] = await Promise.all([
    compiler.runJob(job),
    compiler.runJob({ ...job, verify: () => { compiler.close(); return null; } }),
  ]);
  assert.ok(accepted.success && !stale.success);
  assert.deepEqual(stale.errors.map(({ kind }) => kind), ["stale"]);
  assert.equal(calls, 1);
});
