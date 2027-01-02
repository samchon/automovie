import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "./index";
import { createJobQueue } from "./internal/job/createJobQueue";
import { TrialExhausted } from "./internal/job/TrialExhausted";
import { createDatabase } from "./internal/records/createDatabase";
import { createStorage } from "./internal/test/createStorage";

test("queued work keeps its admitted producer, verifier and session limits", async () => {
  const jobs = { concurrency: 1, maximumBytes: 1 };
  using compiler = new AutoMovieCompiler({ jobs });
  const storage = createStorage();
  const calls: string[] = [];
  const request = {
    name: "sample", identity: "source", sdkIdentity: "build", maximumBytes: 1, storage,
    async run() {
      calls.push("run");
      return { identity: "source", bytes: Uint8Array.of(7) };
    },
    verify(bytes: Uint8Array): string | null {
      calls.push("verify");
      return bytes[0] === 7 ? null : "Unexpected bytes";
    },
  };
  const first = compiler.runJob(request);
  const next = { ...request };
  request.run = async () => ({ identity: "source", bytes: Uint8Array.of(9) });
  request.verify = () => "Replaced verifier";
  jobs.concurrency = jobs.maximumBytes = -1;
  const peer = compiler.runJob(next);
  const results = await Promise.all([first, peer]);
  for (const result of results) {
    assert.ok(result.success);
    assert.deepEqual([...result.value.bytes], [7]);
  }
  assert.deepEqual(calls, ["run", "verify"]);
  assert.deepEqual(storage.calls, ["read", "store"]);
});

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

test.each(["reading", "verifying"])("detaches a verifier while %s and leaves stored bytes to its peer", async (phase: string): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const storage = createStorage();
  const address: string = AutoMovieCompiler.jobAddress("sample", "source", "build");
  storage.objects.set(address, { generation: "old", bytes: Uint8Array.of(4), size: 1 });
  const abort = new AbortController();
  let start!: () => void;
  let release!: () => void;
  const started = new Promise<void>((resolve) => { start = resolve; });
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let checks: number = 0;
  let runs: number = 0;
  const accepted: number[] = [];
  const job: IAutoMovieCompilerJobRequest = {
    name: "sample", identity: "source", sdkIdentity: "build", maximumBytes: 1,
    storage: {
      ...storage,
      async read(key) {
        if (phase === "reading") {
          start();
          await gate;
        }
        return storage.read(key);
      },
    },
    async run() {
      ++runs;
      return { stage: "unexpected", message: "Rebuilt a stored result." };
    },
    async verify() {
      ++checks;
      if (phase === "verifying") {
        start();
        await gate;
      }
      return "Refused by the detached caller.";
    },
  };
  const first = compiler.runJob({ ...job, signal: abort.signal });
  const second = compiler.runJob({
    ...job,
    async verify(bytes) {
      accepted.push(...bytes);
      return null;
    },
  });
  await started;
  abort.abort();
  if (phase === "reading") release();
  await new Promise<void>((resolve) => setImmediate(resolve));
  const beforeRelease = accepted.slice();
  release();
  const [detached, peer] = await Promise.all([first, second]);
  assert.ok(!detached.success && detached.errors[0]?.kind === "stale");
  assert.deepEqual({ checks, runs, calls: storage.calls, accepted, beforeRelease }, {
    checks: phase === "reading" ? 0 : 1, runs: 0, calls: ["read"], accepted: [4], beforeRelease: [4],
  });
  assert.ok(peer.success);
  assert.deepEqual(peer.value.bytes, Uint8Array.of(4));
  assert.equal(peer.warnings?.length ?? 0, 0);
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
  const trial = AutoMovieCompiler.createJobTrial();
  const job: IAutoMovieCompilerJobRequest = {
    trial, name: "item", identity: "input", sdkIdentity: "build", maximumBytes: 1,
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
  const { spent, live, reserved } = trial.usage();
  assert.deepEqual([spent.publications, spent.verifications, spent.handouts], [1, 2, 0]);
  assert.deepEqual([live, reserved], [0, 0]);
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

function createBarrier(): {
  readonly wait: Promise<void>;
  readonly release: () => void;
} {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

test("#8751 skips payload reads for forced and oversized stored jobs while keeping exact-limit hits, torn, race, abort, and failed-store invariants", async (): Promise<void> => {
  const HEADER_BYTES: number = 16;
  const objects = new Map<string, { generation: string; bytes: Uint8Array; reportedSize?: number }>();
  let headerReads: number = 0;
  let headerBytesRead: number = 0;
  let payloadReads: number = 0;
  let payloadBytesRead: number = 0;
  let storeCalls: number = 0;
  let nextGen: number = 0;
  let readGate: ReturnType<typeof createBarrier> | null = null;
  let readEntered: ReturnType<typeof createBarrier> | null = null;
  let storeHook: ((expected: string | null) => Promise<"allow" | "conflict" | "throw">) | null = null;

  const storage: IAutoMovieCompilerJobRequest["storage"] = {
    async read(address) {
      throw new Error(`Unexpected unbounded read for ${address}`);
    },
    async readBounded(address, options) {
      if (readEntered) readEntered.release();
      if (readGate) {
        await new Promise<void>((resolve, reject) => {
          const onAbort = (): void => reject(new Error("aborted during read"));
          if (options.signal?.aborted) {
            reject(new Error("aborted during read"));
            return;
          }
          options.signal?.addEventListener("abort", onAbort, { once: true });
          readGate!.wait.then(() => {
            options.signal?.removeEventListener("abort", onAbort);
            resolve();
          });
        });
      }
      if (options.signal?.aborted) throw new Error("aborted during read");
      const entry = objects.get(address);
      if (!entry) return null;
      ++headerReads;
      headerBytesRead += HEADER_BYTES;
      const size: number = entry.reportedSize ?? entry.bytes.length;
      if (options.payload === false || (options.maximumBytes !== undefined && size > options.maximumBytes)) {
        return { generation: entry.generation, size, bytes: null };
      }
      ++payloadReads;
      payloadBytesRead += entry.bytes.length;
      return { generation: entry.generation, size, bytes: new Uint8Array(entry.bytes) };
    },
    async store({ address, bytes, expected }) {
      ++storeCalls;
      if (storeHook) {
        const verdict = await storeHook(expected);
        if (verdict === "throw") throw new Error("disk full");
        if (verdict === "conflict") return false;
      }
      const current = objects.get(address)?.generation ?? null;
      if (current !== expected) return false;
      objects.set(address, { generation: `gen-${++nextGen}`, bytes: new Uint8Array(bytes) });
      return true;
    },
  };

  const resetCounts = (): void => {
    headerReads = 0;
    headerBytesRead = 0;
    payloadReads = 0;
    payloadBytesRead = 0;
    storeCalls = 0;
  };

  using compiler = new AutoMovieCompiler();
  const limit: number = 64;
  const address: string = AutoMovieCompiler.jobAddress("asset", "id-1", "sdk-1");

  // 1. Missing entry -> 0 payload reads, 1 build, conditional store(expected: null).
  let runs: number = 0;
  let verifies: number = 0;
  const exactBytes = new Uint8Array(limit).fill(7);
  const miss = await compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, storage,
    run: async () => ({ identity: "id-1", bytes: new Uint8Array(exactBytes) }),
    verify: () => { ++verifies; return null; },
  });
  assert.ok(miss.success);
  assert.equal(miss.value.bytes.length, limit);
  assert.deepEqual([headerReads, payloadReads, payloadBytesRead, storeCalls, verifies], [0, 0, 0, 1, 1]);
  const gen1: string = objects.get(address)!.generation;

  // 2. Exact limit hit (B = limit) -> 1 header read (<=16B), 1 payload read (limit B), 0 builds, 1 verify.
  resetCounts();
  runs = 0;
  verifies = 0;
  const hit = await compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, storage,
    run: async () => { ++runs; return { identity: "id-1", bytes: new Uint8Array(limit) }; },
    verify: () => { ++verifies; return null; },
  });
  assert.ok(hit.success);
  assert.deepEqual([headerReads, headerBytesRead, payloadReads, payloadBytesRead, runs, verifies, storeCalls], [1, 16, 1, limit, 0, 1, 0]);

  // 3. Forced replacement (`replace: true`) -> 0 old payload bytes read, <=16B header check, skips old verify, conditional store against gen1.
  resetCounts();
  runs = 0;
  verifies = 0;
  const forcedBytes = new Uint8Array(limit).fill(9);
  const forced = await compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, replace: true, storage,
    run: async () => { ++runs; return { identity: "id-1", bytes: new Uint8Array(forcedBytes) }; },
    verify: (bytes) => { ++verifies; assert.equal(bytes[0], 9); return null; },
  });
  assert.ok(forced.success);
  assert.deepEqual([headerReads, headerBytesRead, payloadReads, payloadBytesRead, runs, verifies, storeCalls], [1, 16, 0, 0, 1, 1, 1]);
  assert.notEqual(objects.get(address)!.generation, gen1);

  // 4. One byte over limit (B = limit + 1) -> 0 old payload bytes read, <=16B header check, skips old verify,
  //    preserves over-limit storage warning, rebuilds and conditionally stores.
  objects.set(address, { generation: "gen-over", bytes: new Uint8Array(limit + 1).fill(5) });
  resetCounts();
  runs = 0;
  verifies = 0;
  const over = await compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, storage,
    run: async () => { ++runs; return { identity: "id-1", bytes: new Uint8Array(limit).fill(3) }; },
    verify: (bytes) => { ++verifies; assert.equal(bytes[0], 3); return null; },
  });
  assert.ok(over.success);
  assert.deepEqual([headerReads, headerBytesRead, payloadReads, payloadBytesRead, runs, verifies, storeCalls], [1, 16, 0, 0, 1, 1, 1]);
  assert.ok(over.warnings?.some((w) => w.kind === "storage" && w.reason.includes(`${limit + 1}`)));

  // 5. Torn stored entry (reportedSize !== bytes.length within limit) -> warns storage, skips old verify, rebuilds.
  objects.set(address, { generation: "gen-torn", bytes: new Uint8Array(10), reportedSize: 12 });
  resetCounts();
  runs = 0;
  verifies = 0;
  const torn = await compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, storage,
    run: async () => { ++runs; return { identity: "id-1", bytes: new Uint8Array(limit).fill(4) }; },
    verify: (bytes) => { ++verifies; assert.equal(bytes[0], 4); return null; },
  });
  assert.ok(torn.success);
  assert.equal(runs, 1);
  assert.equal(verifies, 1);
  assert.ok(torn.warnings?.some((w) => w.kind === "storage"));

  // 6. Verifier rejection on stored entry -> warns storage, rebuilds against observed generation, stores.
  const validBeforeReject: string = objects.get(address)!.generation;
  resetCounts();
  runs = 0;
  const seenVerifyFirstBytes: number[] = [];
  const rejectedHit = await compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, storage,
    run: async () => { ++runs; return { identity: "id-1", bytes: new Uint8Array(limit).fill(6) }; },
    verify: (bytes) => {
      seenVerifyFirstBytes.push(bytes[0]!);
      return bytes[0] === 4 ? "stale magic" : null;
    },
  });
  assert.ok(rejectedHit.success);
  assert.deepEqual(seenVerifyFirstBytes, [4, 6]);
  assert.equal(runs, 1);
  assert.notEqual(objects.get(address)!.generation, validBeforeReject);

  // 7. Concurrent replacement conflict and failed store both preserve last valid generation intact.
  const intactGen: string = objects.get(address)!.generation;
  const intactByte: number = objects.get(address)!.bytes[0]!;
  storeHook = async () => "conflict";
  const conflict = await compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, replace: true, storage,
    run: async () => ({ identity: "id-1", bytes: new Uint8Array(limit).fill(8) }),
    verify: () => null,
  });
  assert.equal(conflict.success, false);
  assert.equal(conflict.errors[0]?.kind, "stale");
  assert.equal(objects.get(address)!.generation, intactGen);
  assert.equal(objects.get(address)!.bytes[0], intactByte);

  storeHook = async () => "throw";
  const failedStore = await compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, replace: true, storage,
    run: async () => ({ identity: "id-1", bytes: new Uint8Array(limit).fill(8) }),
    verify: () => null,
  });
  assert.equal(failedStore.success, false);
  assert.equal(failedStore.errors[0]?.kind, "storage");
  assert.equal(objects.get(address)!.generation, intactGen);
  assert.equal(objects.get(address)!.bytes[0], intactByte);
  storeHook = null;

  // 8. Abort during read settles as stale without building or storing.
  readGate = createBarrier();
  readEntered = createBarrier();
  runs = 0;
  const controller = new AbortController();
  const pendingAbort = compiler.runJob({
    name: "asset", identity: "id-1", sdkIdentity: "sdk-1", maximumBytes: limit, storage,
    signal: controller.signal,
    run: async () => { ++runs; return { identity: "id-1", bytes: new Uint8Array(limit) }; },
    verify: () => null,
  });
  await readEntered.wait;
  controller.abort();
  readGate.release();
  const abortedRes = await pendingAbort;
  assert.equal(abortedRes.success, false);
  assert.equal(abortedRes.errors[0]?.kind, "stale");
  assert.equal(runs, 0);
  readGate = null;
  readEntered = null;
});

test("#8755/#8756 bounds aggregate slots and reserved bytes including slow writers, deduplicates equivalent verifiers across intervening peers, preserves shared work on disconnect, and cancels queued work on shutdown", async (): Promise<void> => {
  // 1. Bounded admission gate: C=2 slots, Q=100 bytes across independent keys including slow writer in `store`.
  using bounded = new AutoMovieCompiler({ jobs: { concurrency: 2, maximumBytes: 100 } });
  const started: string[] = [];
  let active: number = 0;
  let maxActive: number = 0;
  let reserved: number = 0;
  let maxReserved: number = 0;
  const runBarriers = new Map<string, ReturnType<typeof createBarrier>>();
  const storeBarrier = createBarrier();
  const storeEntered = createBarrier();
  const k1Address: string = AutoMovieCompiler.jobAddress("job", "k1", "v1");
  const storage: IAutoMovieCompilerJobRequest["storage"] = {
    async read() { return null; },
    async store({ address }) {
      if (address === k1Address) {
        storeEntered.release();
        await storeBarrier.wait;
      }
      return true;
    },
  };
  const launch = (id: string, maxBytes: number, signal?: AbortSignal) => {
    const barrier = createBarrier();
    runBarriers.set(id, barrier);
    return bounded.runJob({
      name: "job", identity: id, sdkIdentity: "v1", maximumBytes: maxBytes, storage,
      ...(signal ? { signal } : {}),
      async run() {
        started.push(id);
        ++active;
        reserved += maxBytes;
        if (active > maxActive) maxActive = active;
        if (reserved > maxReserved) maxReserved = reserved;
        await barrier.wait;
        --active;
        reserved -= maxBytes;
        return { identity: id, bytes: new Uint8Array(1).fill(1) };
      },
      verify: () => null,
    });
  };

  // Oversized request exceeding session byte budget fails immediately with 0 starts (no deadlock).
  const tooBig = await bounded.runJob({
    name: "job", identity: "huge", sdkIdentity: "v1", maximumBytes: 101, storage,
    run: async () => { started.push("huge"); return { identity: "huge", bytes: new Uint8Array(1) }; },
    verify: () => null,
  });
  assert.equal(tooBig.success, false);
  assert.equal(tooBig.errors[0]?.kind, "result");
  assert.deepEqual(started, []);

  // Launch k1 (60B) + k2 (40B) = 100B (2 slots full); k3 (40B) and k4 (30B, will abort while queued) must wait.
  const k4Abort = new AbortController();
  const p1 = launch("k1", 60);
  const p2 = launch("k2", 40);
  const p3 = launch("k3", 40);
  const p4 = launch("k4", 30, k4Abort.signal);

  // Release k1's run so k1 enters slow `store` (still holding its 60B slot!). k3 must NOT start yet.
  runBarriers.get("k1")!.release();
  await storeEntered.wait;
  assert.deepEqual(started, ["k1", "k2"]);

  // Cancel queued k4 while full -> k4 settles immediately as stale with 0 starts.
  k4Abort.abort();
  const r4 = await p4;
  assert.equal(r4.success, false);
  assert.equal(r4.errors[0]?.kind, "stale");
  assert.deepEqual(started, ["k1", "k2"]);

  // Finish k2 (frees 1 slot + 40B -> k3 (40B) can now start alongside slow-writing k1!).
  runBarriers.get("k2")!.release();
  assert.ok((await p2).success);
  storeBarrier.release();
  runBarriers.get("k3")!.release();
  assert.ok((await p1).success);
  assert.ok((await p3).success);
  assert.deepEqual(started, ["k1", "k2", "k3"]);
  assert.ok(maxActive <= 2 && maxReserved <= 100);

  // 2. Equivalent verifier deduplication across intervening distinct verifier (#7647 preserved)
  //    AND disconnect preservation when first caller aborts while surviving peer remains.
  using compiler = new AutoMovieCompiler();
  const mem = createStorage();
  const gate = createBarrier();
  const entered = createBarrier();
  let runAborted: boolean = false;
  let sharedVerifyCount: number = 0;
  let distinctVerifyCount: number = 0;
  const sharedVerify = (bytes: Uint8Array): string | null => {
    ++sharedVerifyCount;
    bytes.fill(77);
    return null;
  };
  const distinctVerify = (): string => {
    ++distinctVerifyCount;
    return "different policy";
  };
  const caller1Abort = new AbortController();
  const baseReq = {
    name: "shared", identity: "x", sdkIdentity: "v1", maximumBytes: 8, storage: mem,
    async run(signal: AbortSignal) {
      signal.addEventListener("abort", () => { runAborted = true; }, { once: true });
      entered.release();
      await gate.wait;
      return { identity: "x", bytes: Uint8Array.of(1, 2, 3) };
    },
  };
  const c1 = compiler.runJob({ ...baseReq, verify: sharedVerify, signal: caller1Abort.signal });
  const cDistinct = compiler.runJob({ ...baseReq, verify: distinctVerify });
  const c2 = compiler.runJob({ ...baseReq, verify: sharedVerify });
  await entered.wait;
  // Disconnect caller 1 while c2 and cDistinct remain active -> shared work stays alive.
  caller1Abort.abort();
  const r1 = await c1;
  assert.equal(r1.success, false);
  assert.equal(r1.errors[0]?.kind, "stale");
  assert.equal(runAborted, false);
  gate.release();
  const [rDistinct, r2] = await Promise.all([cDistinct, c2]);
  assert.equal(rDistinct.success, false);
  assert.equal(rDistinct.errors[0]?.kind, "result");
  assert.ok(r2.success);
  assert.deepEqual([...r2.value.bytes], [1, 2, 3]);
  // Shared verifier ran ONCE (shared across c1 & c2 even with intervening cDistinct); distinct verifier ran ONCE.
  assert.equal(sharedVerifyCount, 1);
  assert.equal(distinctVerifyCount, 1);

  // 3. Shutdown cancels queued work and settles all callers cleanly.
  const closing = new AutoMovieCompiler({ jobs: { concurrency: 1, maximumBytes: 16 } });
  const holdActive = createBarrier();
  const activeEntered = createBarrier();
  let queuedRan: boolean = false;
  const activeJob = closing.runJob({
    name: "shutdown", identity: "a", sdkIdentity: "v1", maximumBytes: 8, storage: createStorage(),
    async run(signal) {
      activeEntered.release();
      await new Promise<void>((resolve) => {
        signal.addEventListener("abort", () => resolve(), { once: true });
        holdActive.wait.then(resolve);
      });
      return { identity: "a", bytes: Uint8Array.of(1) };
    },
    verify: () => null,
  });
  await activeEntered.wait;
  const queuedJob = closing.runJob({
    name: "shutdown", identity: "b", sdkIdentity: "v1", maximumBytes: 8, storage: createStorage(),
    async run() {
      queuedRan = true;
      return { identity: "b", bytes: Uint8Array.of(2) };
    },
    verify: () => null,
  });
  closing.close();
  const [resA, resB] = await Promise.all([activeJob, queuedJob]);
  assert.equal(resA.success, false);
  assert.equal(resA.errors[0]?.kind, "stale");
  assert.equal(resB.success, false);
  assert.equal(resB.errors[0]?.kind, "stale");
  assert.equal(queuedRan, false);
});

test("createJobQueue detaches session abort listeners across mixed verifiers and avoids joining draining aborted cohorts", async () => {
  const { createJobQueue } = await import("./internal/job/createJobQueue");
  const { createDatabase } = await import("./internal/records/createDatabase");
  const db = createDatabase();
  let added: number = 0;
  let removed: number = 0;
  const origAdd = db.signal.addEventListener.bind(db.signal);
  const origRemove = db.signal.removeEventListener.bind(db.signal);
  const trackedSignal = new Proxy(db.signal, {
    get(target, prop) {
      if (prop === "addEventListener") {
        return (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
          if (type === "abort") ++added;
          return origAdd(type, listener, options);
        };
      }
      if (prop === "removeEventListener") {
        return (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) => {
          if (type === "abort") ++removed;
          return origRemove(type, listener, options);
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const trackedDb = { ...db, signal: trackedSignal };
  const enqueue = createJobQueue(trackedDb);
  try {
    // 1. Joined distinct verifier finishes LAST (after root resolves): session abort listener must still detach (added === removed).
    const mem = createStorage();
    const joinVerifyHold = createBarrier();
    const joinVerifyEntered = createBarrier();
    const pRoot = enqueue("", {
      name: "mixed-detach", identity: "k1", sdkIdentity: "v1", maximumBytes: 8, storage: mem,
      run: async () => ({ identity: "k1", bytes: Uint8Array.of(9, 8) }),
      verify: () => null,
    });
    const pJoin = enqueue("", {
      name: "mixed-detach", identity: "k1", sdkIdentity: "v1", maximumBytes: 8, storage: mem,
      run: async () => ({ identity: "k1", bytes: Uint8Array.of(9, 8) }),
      async verify() {
        joinVerifyEntered.release();
        await joinVerifyHold.wait;
        return null;
      },
    });
    assert.ok((await pRoot).success);
    await joinVerifyEntered.wait;
    assert.equal(added - removed, 1);
    joinVerifyHold.release();
    assert.ok((await pJoin).success);
    assert.equal(added, 1);
    assert.equal(removed, 1);

    // 2. Joined distinct verifier rejects LAST: session abort listener must still detach cleanly.
    const mem2 = createStorage();
    const rejectHold = createBarrier();
    const rejectEntered = createBarrier();
    const pOk = enqueue("", {
      name: "mixed-reject", identity: "k2", sdkIdentity: "v1", maximumBytes: 8, storage: mem2,
      run: async () => ({ identity: "k2", bytes: Uint8Array.of(7) }),
      verify: () => null,
    });
    const pThrow = enqueue("", {
      name: "mixed-reject", identity: "k2", sdkIdentity: "v1", maximumBytes: 8, storage: mem2,
      run: async () => ({ identity: "k2", bytes: Uint8Array.of(7) }),
      async verify() {
        rejectEntered.release();
        await rejectHold.wait;
        throw new Error("verifier boom");
      },
    });
    assert.ok((await pOk).success);
    await rejectEntered.wait;
    rejectHold.release();
    await assert.rejects(pThrow, /verifier boom/);
    assert.equal(added, 2);
    assert.equal(removed, 2);

    // 3. Retry arriving after last caller aborts while old work is still draining behind a barrier
    //    must NOT join the aborted cohort; it must queue cleanly, run a fresh build, and succeed.
    const mem3 = createStorage();
    const oldEntered = createBarrier();
    const oldDrain = createBarrier();
    let builds: number = 0;
    const c1Abort = new AbortController();
    const first = enqueue("", {
      name: "retry-drain", identity: "k3", sdkIdentity: "v1", maximumBytes: 8, storage: mem3,
      signal: c1Abort.signal,
      async run() {
        ++builds;
        oldEntered.release();
        await oldDrain.wait;
        return { identity: "k3", bytes: Uint8Array.of(1) };
      },
      verify: () => null,
    });
    await oldEntered.wait;
    c1Abort.abort();
    const rFirst = await first;
    assert.equal(rFirst.success, false);
    assert.equal(rFirst.errors[0]?.kind, "stale");
    // Old work is still draining behind `oldDrain`; submit retry before releasing it.
    const retry = enqueue("", {
      name: "retry-drain", identity: "k3", sdkIdentity: "v1", maximumBytes: 8, storage: mem3,
      async run() {
        ++builds;
        return { identity: "k3", bytes: Uint8Array.of(42) };
      },
      verify: () => null,
    });
    assert.equal(builds, 1);
    oldDrain.release();
    const rRetry = await retry;
    assert.ok(rRetry.success);
    assert.deepEqual([...rRetry.value.bytes], [42]);
    assert.equal(builds, 2);
    assert.equal(added, removed);
  } finally {
    db.close();
  }
});

test.each([8, 16])("admit %i waiters in order without moving or searching their peers", async (count) => {
  using compiler = new AutoMovieCompiler({ jobs: { concurrency: 1, maximumBytes: 1 } });
  const storage = createStorage();
  const entered = createBarrier();
  const release = createBarrier();
  const started: number[] = [];
  const ask = (i: number, signal?: AbortSignal) => compiler.runJob({
    name: "admit", identity: String(i), sdkIdentity: "sdk", maximumBytes: 1, storage, signal,
    async run() {
      started.push(i);
      if (!i) {
        entered.release();
        await release.wait;
      }
      return { identity: String(i), bytes: Uint8Array.of(i) };
    },
    verify: () => null,
  });
  const first = ask(0);
  const controls = Array.from({ length: count }, () => new AbortController());
  const queued = controls.map((controller, i) => ask(i + 1, controller.signal));
  await entered.wait;
  const shift = Array.prototype.shift;
  const indexOf = Array.prototype.indexOf;
  const waiter = (item: unknown): boolean => typeof item === "object" && item !== null &&
    "reserveBytes" in item && "resolve" in item && "detach" in item;
  let moved = 0;
  let searched = 0;
  try {
    Array.prototype.shift = function(this: unknown[]) {
      if (waiter(this[0])) moved += this.length - 1;
      return shift.call(this);
    };
    Array.prototype.indexOf = function(this: unknown[], item: unknown, from?: number) {
      const index = indexOf.call(this, item, from);
      if (waiter(item)) searched += index + 1;
      return index;
    };
    for (let i = count - 1; i >= 0; i -= 2) controls[i]!.abort();
    assert.deepEqual(started, [0]);
    release.release();
    assert.ok((await first).success);
    const answers = await Promise.all(queued);
    assert.deepEqual(answers.map(({ success }) => success), controls.map((_, i) => i % 2 === 0));
    assert.deepEqual(started, [0, ...controls.flatMap((_, i) => i % 2 === 0 ? [i + 1] : [])]);
  } finally {
    Array.prototype.shift = shift;
    Array.prototype.indexOf = indexOf;
  }
  assert.deepEqual({ moved, searched }, { moved: 0, searched: 0 });
});

test.each([false, true])("verification copies stay charged until settlement with surviving subscriber %s", async (survives) => {
  using compiler = new AutoMovieCompiler({ jobs: { concurrency: 1, maximumBytes: 2 } });
  const storage = createStorage();
  const entered = createBarrier();
  const release = createBarrier();
  const abort = new AbortController();
  const steps: string[] = [];
  const job: IAutoMovieCompilerJobRequest = {
    trial: AutoMovieCompiler.createJobTrial(),
    name: "verify", identity: "a", sdkIdentity: "sdk", maximumBytes: 1, storage,
    async run() {
      steps.push("run");
      return { identity: "a", bytes: Uint8Array.of(1) };
    },
    async verify(bytes) {
      steps.push("first");
      bytes[0] = 9;
      entered.release();
      await release.wait;
      assert.equal(bytes[0], 9);
      if (survives) return "refused";
      throw new Error("late rejection");
    },
  };
  const first = compiler.runJob({ ...job, signal: abort.signal });
  const shared = survives ? compiler.runJob(job) : undefined;
  const peer = compiler.runJob({
    ...job,
    verify(bytes) {
      steps.push("peer");
      assert.deepEqual(bytes, Uint8Array.of(1));
      return null;
    },
  });
  await entered.wait;
  const follower = (): ReturnType<AutoMovieCompiler["runJob"]> => compiler.runJob({
    ...job, identity: "b", maximumBytes: 2,
    async run() { return { identity: "b", bytes: Uint8Array.of(2, 3) }; },
    verify() { steps.push("follower"); return null; },
  });
  const queued = follower();
  abort.abort();
  const cancelled = await first;
  assert.ok(!cancelled.success && cancelled.errors[0]?.kind === "stale");
  await new Promise<void>((resolve) => setImmediate(resolve));
  const before = { steps: steps.slice(), writes: storage.calls.filter((call) => call === "store").length };
  const pending = job.trial!.usage();
  // A detached verifier still owns its copy after the first gate has
  // opened for the follower. A surviving caller also holds the candidate.
  assert.equal(pending.live, survives ? 2 : 1);
  assert.equal(pending.reserved, survives ? 1 : 0);
  release.release();
  const [decision, published, next] = await Promise.all([shared, peer, queued]);
  assert.deepEqual(before, survives
    ? { steps: ["run", "first"], writes: 0 }
    : { steps: ["run", "first", "peer"], writes: 1 });
  if (survives) assert.ok(decision && !decision.success && decision.errors[0]?.kind === "result");
  assert.ok(published.success);
  assert.equal(next.success, survives);
  if (!next.success) {
    assert.equal(next.errors[0]?.kind, "result");
    assert.ok((await follower()).success);
  }
  assert.deepEqual(steps, ["run", "first", "peer", "follower"]);
  assert.equal(job.trial!.usage().live, 0);
  assert.equal(job.trial!.usage().reserved, 0);
  assert.deepEqual([...storage.objects.values()].map(({ bytes }) => [...bytes!]), [[1], [2, 3]]);
  assert.equal(storage.calls.filter((call) => call === "store").length, 2);
});

test("closing while verifying detaches callers and prevents late publication", async () => {
  using compiler = new AutoMovieCompiler({ jobs: { concurrency: 1, maximumBytes: 1 } });
  const storage = createStorage();
  const entered = createBarrier();
  const release = createBarrier();
  const job: IAutoMovieCompilerJobRequest = {
    trial: AutoMovieCompiler.createJobTrial(),
    name: "close", identity: "a", sdkIdentity: "sdk", maximumBytes: 1, storage,
    async run() { return { identity: "a", bytes: Uint8Array.of(1) }; },
    async verify() {
      entered.release();
      await release.wait;
      return null;
    },
  };
  const rows = Promise.all([compiler.runJob(job), compiler.runJob({ ...job, replace: true })]);
  await entered.wait;
  compiler.close();
  const settled = await Promise.race([rows, new Promise<null>((resolve) => setImmediate(resolve, null))]);
  release.release();
  const final = await rows;
  assert.deepEqual(storage.calls, ["read"]);
  assert.deepEqual(final.map((row) => row.success ? "published" : row.errors[0]?.kind), ["stale", "stale"]);
  assert.deepEqual(settled, final);
  const { spent } = job.trial!.usage();
  assert.equal(spent.builds, 1);
  assert.equal(spent.publications, 0);
  assert.equal(spent.handouts, 0);
});

test.each(["abort", "close", "conflict", "install"])("job storage checks current after matching generation, %s", async (action) => {
  using compiler = new AutoMovieCompiler();
  const controller = new AbortController();
  const decisions: boolean[] = [];
  const installed: number[] = [];
  const result = await compiler.runJob({
    name: "guard", identity: "input", sdkIdentity: "sdk", maximumBytes: 1,
    signal: controller.signal,
    storage: {
      read: async () => null,
      async store({ expected, bytes, current }) {
        assert.equal(expected, null);
        assert.ok(current);
        decisions.push(current());
        if (action === "abort") controller.abort();
        if (action === "close") compiler.close();
        decisions.push(current(), current());
        if (!current() || action === "conflict") return false;
        installed.push(...bytes);
        return true;
      },
    },
    run: async () => ({ identity: "input", bytes: Uint8Array.of(3) }),
    verify: () => null,
  });
  const valid = action === "install" || action === "conflict";
  assert.deepEqual(decisions, [true, valid, valid]);
  assert.deepEqual(installed, action === "install" ? [3] : []);
  assert.deepEqual(result.success ? [] : result.errors.map(({ kind }) => kind),
    action === "install" ? [] : ["stale"]);
});

test.each([1, 2])("detached verifier shares a %i byte aggregate limit until settlement", async (maximumBytes) => {
  using compiler = new AutoMovieCompiler({ jobs: { concurrency: 1, maximumBytes } });
  const trial = AutoMovieCompiler.createJobTrial();
  const storage = createStorage();
  const started = createBarrier();
  const finish = createBarrier();
  const abort = new AbortController();
  const runs: string[] = [];
  const job = (identity: string): IAutoMovieCompilerJobRequest => ({
    trial, storage, name: "aggregate", identity, sdkIdentity: "sdk", maximumBytes: 1,
    async run() {
      runs.push(identity);
      return { identity, bytes: Uint8Array.of(3) };
    },
    verify: () => null,
  });
  const first = compiler.runJob({
    ...job("a"), signal: abort.signal,
    async verify() {
      started.release();
      await finish.wait;
      return null;
    },
  });
  await started.wait;
  abort.abort();
  const cancelled = await first;
  assert.ok(!cancelled.success && cancelled.errors[0]?.kind === "stale");
  try {
    const second = await compiler.runJob(job("b"));
    assert.equal(second.success, maximumBytes === 2);
    if (!second.success) assert.equal(second.errors[0]?.kind, "result");
    assert.equal(trial.usage().live, 1);
  } finally {
    finish.release();
  }
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(trial.usage().live, 0);
  if (maximumBytes === 1) assert.ok((await compiler.runJob(job("b"))).success);
  assert.deepEqual(runs, maximumBytes === 1 ? ["a", "b", "b"] : ["a", "b"]);
  assert.equal(trial.usage().reserved, 0);
  assert.equal(storage.calls.filter((call) => call === "store").length, 1);
});

test.each([false, true])("joined jobs count entry snapshots independently of private identity work, host=%s", async (host) => {
  async function capture(tracked: boolean) {
    const trial = AutoMovieCompiler.createJobTrial();
    const entries: string[] = [];
    const identities: string[] = [];
    const database = createDatabase(host ? {
      identity(entry) {
        identities.push(entry);
        return {
          productionDigest: entry, compilerDigest: "compiler", runtime: "node",
          platform: "win32", architecture: "x64",
        };
      },
    } : {});
    try {
      const queue = createJobQueue({
        ...database,
        snapshot(entry) {
          entries.push(entry);
          return database.snapshot(entry);
        },
      });
      const storage = createStorage();
      const request: IAutoMovieCompilerJobRequest = {
        name: "cohort", identity: "same", sdkIdentity: "compiler", storage, maximumBytes: 1,
        ...(tracked && { trial }),
        run: async () => ({ identity: "same", bytes: Uint8Array.of(8) }),
        verify: () => null,
      };
      const callers = ["left", "right", "left", "right"];
      const answers = await Promise.all(callers.map((entry) => queue(entry, request)));
      assert.ok(answers.every((answer) => answer.success));
      assert.deepEqual(entries.slice(0, callers.length), callers);
      assert.deepEqual(identities, host ? entries : []);
      if (host) assert.ok(entries.length > callers.length);
      else assert.deepEqual(entries, callers);
      assert.deepEqual(storage.calls, ["read", "store"]);
      const { spent } = trial.usage();
      assert.equal(spent.joins, tracked ? callers.length - 1 : 0);
      assert.equal(spent.dependencies, tracked ? entries.length + callers.length : 0);
      return entries;
    } finally {
      database.close();
    }
  }
  assert.deepEqual(await capture(true), await capture(false));
});

test("a refused generation lookup cannot reach storage, production or verification", async () => {
  using compiler = new AutoMovieCompiler();
  const trial = AutoMovieCompiler.createJobTrial({ dependencies: 0 }, "bounded");
  const calls: string[] = [];
  const result = await compiler.runJob({
    trial, name: "refused", identity: "input", sdkIdentity: "sdk", maximumBytes: 1,
    storage: {
      get read() {
        calls.push("read");
        return async () => null;
      },
      async store() { calls.push("store"); return false; },
    },
    get run() {
      calls.push("get run");
      return async () => { calls.push("run"); return { identity: "input", bytes: Uint8Array.of(1) }; };
    },
    get verify() {
      calls.push("get verify");
      return () => { calls.push("verify"); return null; };
    },
  });
  assert.ok(!result.success && result.errors[0]?.kind === "result");
  assert.deepEqual(calls, []);
  assert.equal(trial.usage().exceeded, "dependencies");
  assert.equal(trial.usage().reserved, 0);
});

test.each(["delivery", "registration", "verification", "refusal", "abort"])(
  "a caller settles once across reentrant detach and failed cleanup (%s)", async (stage) => {
    const database = createDatabase();
    const trial = AutoMovieCompiler.createJobTrial();
    const controller = new AbortController();
    const failure = new Error(stage);
    const refusal = new TrialExhausted("live", "verification");
    let callerDrops = 0;
    let sessionDrops = 0;
    let verified = 0;
    let finished!: () => void;
    const detached = new Promise<void>((resolve) => { finished = resolve; });
    const caller = new Proxy(controller.signal, {
      get(target, key) {
        if (key === "addEventListener") return (...args: Parameters<AbortSignal["addEventListener"]>) => {
          target.addEventListener(...args);
          if (stage === "registration") throw failure;
          if (stage === "abort") controller.abort();
        };
        if (key === "removeEventListener") return (...args: Parameters<AbortSignal["removeEventListener"]>) => {
          ++callerDrops;
          target.dispatchEvent(new Event("abort"));
          target.removeEventListener(...args);
          const reason: unknown = undefined;
          throw reason;
        };
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const signal = new Proxy(database.signal, {
      get(target, key) {
        if (key === "removeEventListener") return (...args: Parameters<AbortSignal["removeEventListener"]>) => {
          target.removeEventListener(...args);
          if (++sessionDrops === 1) {
            finished();
            if (stage === "registration" || stage === "verification" || stage === "abort")
              throw new Error("session cleanup");
          }
        };
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    try {
      const source = database.snapshot("")!;
      source.jobs = Object.defineProperty(controller, "signal", { value: caller });
      const queue = createJobQueue({ ...database, signal }, { concurrency: 1, maximumBytes: 1 });
      const job: IAutoMovieCompilerJobRequest = {
        trial, storage: createStorage(), name: "settle", identity: "input", sdkIdentity: "sdk", maximumBytes: 1,
        run: async () => ({ identity: "input", bytes: Uint8Array.of(7) }),
        verify() {
          ++verified;
          if (stage === "verification") throw failure;
          if (stage === "refusal") throw refusal;
          return null;
        },
      };
      const [answer] = await Promise.allSettled([queue("", job)]);
      await detached;
      if (stage === "refusal") {
        assert.ok(answer.status === "fulfilled" && !answer.value.success);
        assert.equal(answer.value.errors[0]?.kind, "result");
        assert.equal(answer.value.errors[0]?.reason, refusal.message);
      } else {
        assert.equal(answer.status, "rejected");
        assert.equal(answer.reason, stage === "verification" || stage === "registration" ? failure : undefined);
      }
      assert.equal(verified, stage === "registration" || stage === "abort" ? 0 : 1);
      assert.deepEqual([callerDrops, sessionDrops, trial.usage().live, trial.usage().reserved], [1, 1, 0, 0]);
      source.jobs = new AbortController();
      const retry = await queue("", { ...job, verify: () => null });
      assert.ok(retry.success);
      assert.deepEqual(retry.value.bytes, Uint8Array.of(7));
      assert.deepEqual([callerDrops, sessionDrops, trial.usage().live, trial.usage().reserved], [1, 2, 0, 0]);
    } finally {
      database.close();
    }
  },
);

test("a throwing session detach releases the only queue slot and byte before retry", async () => {
  const database = createDatabase();
  const trial = AutoMovieCompiler.createJobTrial();
  let detaches = 0;
  const failure = new Error("session detach");
  const signal = new Proxy(database.signal, {
    get(target, key) {
      if (key === "removeEventListener") return (...args: Parameters<AbortSignal["removeEventListener"]>) => {
        target.removeEventListener(...args);
        if (++detaches === 1) throw failure;
      };
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  try {
    const queue = createJobQueue({ ...database, signal }, { concurrency: 1, maximumBytes: 1 });
    const storage = createStorage();
    const job: IAutoMovieCompilerJobRequest = {
      trial, storage, name: "detach", identity: "input", sdkIdentity: "sdk", maximumBytes: 1,
      run: async () => ({ identity: "input", bytes: Uint8Array.of(7) }),
      verify: () => null,
    };
    await assert.rejects(queue("", job), (error) => error === failure);
    assert.equal(trial.usage().reserved, 0);
    assert.equal(trial.usage().live, 0);
    const retry = await queue("", job);
    assert.ok(retry.success);
    assert.deepEqual(retry.value.bytes, Uint8Array.of(7));
    assert.deepEqual(storage.calls, ["read", "store", "read"]);
    assert.equal(detaches, 2);
    assert.equal(trial.usage().reserved, 0);
    assert.equal(trial.usage().live, 0);
  } finally {
    database.close();
  }
});
