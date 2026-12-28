import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "./index";
import { createStorage } from "./internal/test/createStorage";

test.each(["ABCD", "BADC", "AC"])("shared fresh bytes keep each decision in order %s", async (order: string): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const storage: ReturnType<typeof createStorage> = createStorage();
  const source: Uint8Array = Uint8Array.of(8, 12, 19);
  const checks: string[] = [];
  let runs: number = 0;
  function request(id: string): IAutoMovieCompilerJobRequest {
    return {
      name: "sample", identity: "source", sdkIdentity: "build", maximumBytes: 1, storage,
      async run(): Promise<IAutoMovieCompilerJobRequest.IResult> {
        ++runs;
        return { identity: "source", bytes: source.subarray(1, 2) };
      },
      async verify(bytes: Uint8Array): Promise<string | null> {
        checks.push(id);
        assert.deepEqual([...bytes], [12]);
        bytes.fill(23);
        return id === "A" || id === "C" ? `${id} refusal` : null;
      },
    };
  }
  const results = await Promise.all([...order].map((id: string) => compiler.runJob(request(id))));
  assert.deepEqual(checks, [...order]);
  assert.equal(runs, 1);
  for (const [i, result] of results.entries()) {
    const id: string = order[i]!;
    if (id === "A" || id === "C") {
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map(({ kind, reason }) => [kind, reason]), [["result", `${id} refusal`]]);
    } else {
      assert.ok(result.success);
      assert.deepEqual([...result.value.bytes], [12]);
      result.value.bytes.fill(41);
    }
  }
  assert.deepEqual([...source], [8, 12, 19]);
  assert.deepEqual(storage.calls, order === "AC" ? ["read"] : ["read", "store"]);
  assert.deepEqual([...storage.objects.values()].map(({ bytes }) => [...bytes]), order === "AC" ? [] : [[12]]);
});

test("a peer can accept a refused rebuild against the observed generation", async (): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const storage: ReturnType<typeof createStorage> = createStorage();
  const address: string = AutoMovieCompiler.jobAddress("sample", "source", "build");
  storage.objects.set(address, { generation: "old", bytes: Uint8Array.of(4), size: 1 });
  const checks: number[] = [];
  let runs: number = 0;
  const job: IAutoMovieCompilerJobRequest = {
    name: "sample", identity: "source", sdkIdentity: "build", maximumBytes: 1, storage,
    run: async () => ({ identity: "source", bytes: Uint8Array.of(11 + ++runs) }),
    verify(bytes: Uint8Array): string {
      checks.push(bytes[0]!);
      return `Cannot use ${bytes[0]}.`;
    },
  };
  const peer: IAutoMovieCompilerJobRequest = {
    ...job,
    verify(bytes: Uint8Array): null {
      checks.push(bytes[0]!);
      bytes.fill(9);
      return null;
    },
  };
  const [first, second, third] = await Promise.all([
    compiler.runJob(job), compiler.runJob(peer), compiler.runJob(peer),
  ]);
  assert.ok(!first.success);
  assert.deepEqual(first.errors.map(({ kind, reason }) => [kind, reason]), [["result", "Cannot use 12."]]);
  assert.deepEqual(checks, [4, 12, 12]);
  assert.ok(second.success && third.success);
  assert.equal(second.warnings?.filter((w) => w.kind === "storage").length, 1);
  assert.equal(third.warnings?.filter((w) => w.kind === "storage").length, 1);
  assert.notEqual(second.warnings, third.warnings);
  assert.notEqual(second.warnings![0], third.warnings![0]);
  second.value.bytes.fill(8);
  assert.deepEqual([...third.value.bytes], [12]);
  assert.deepEqual([...storage.objects.get(address)!.bytes], [12]);
  assert.deepEqual(storage.calls, ["read", "store"]);
  assert.equal(runs, 1);
});

test.each(["stale", "storage"])("delayed job publication reports a %s failure once", async (kind: string): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const checks: number[] = [];
  let writes: number = 0;
  const job: IAutoMovieCompilerJobRequest = {
    name: "item", identity: "input", sdkIdentity: "build", maximumBytes: 1,
    storage: {
      read: async () => null,
      async store({ bytes, expected }): Promise<boolean> {
        ++writes;
        assert.equal(expected, null);
        assert.deepEqual([...bytes], [2]);
        if (kind === "storage") throw new Error("Write failed.");
        return false;
      },
    },
    run: async () => ({ identity: "input", bytes: Uint8Array.of(2) }),
    verify: () => "Not usable here.",
  };
  const [first, second, third] = await Promise.all([
    compiler.runJob(job),
    compiler.runJob({ ...job, verify: (bytes) => { checks.push(bytes[0]!); return null; } }),
    compiler.runJob({ ...job, verify: () => null }),
  ]);
  assert.ok(!first.success && !second.success && !third.success);
  assert.deepEqual([first, second, third].map((r) => [r.value, r.errors[0]!.kind]), [
    [null, "result"], [null, kind], [null, kind],
  ]);
  assert.deepEqual(checks, [2]);
  assert.equal(writes, 1);
});

test("a thrown shared verifier leaves its independent peer a private snapshot", async (): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const storage: ReturnType<typeof createStorage> = createStorage();
  const problem: Error = new Error("Decoder failed.");
  let runs: number = 0;
  const job: IAutoMovieCompilerJobRequest = {
    name: "item", identity: "input", sdkIdentity: "build", maximumBytes: 1, storage,
    run: async () => ({ identity: "input", bytes: Uint8Array.of(++runs) }),
    verify(bytes: Uint8Array): never {
      bytes.fill(0);
      throw problem;
    },
  };
  const [first, peer] = await Promise.allSettled([
    compiler.runJob(job),
    compiler.runJob({ ...job, verify: (bytes: Uint8Array) => bytes[0] === 1 ? null : "Modified." }),
  ]);
  assert.ok(first.status === "rejected" && first.reason === problem);
  assert.ok(peer.status === "fulfilled" && peer.value.success);
  assert.deepEqual([...peer.value.value.bytes], [1]);
  assert.equal(runs, 1);
  assert.deepEqual(storage.calls, ["read", "store"]);
});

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
