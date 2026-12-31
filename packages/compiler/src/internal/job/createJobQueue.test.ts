import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCompilerJobRequest, IAutoMovieCompilerStorage } from "../../session";
import type { IDatabase } from "../records/IDatabase";
import { createDatabase } from "../records/createDatabase";
import { sequence } from "../test/sequence";
import { createJobQueue } from "./createJobQueue";

function oneByte(bytes: Uint8Array): string | null {
  return bytes.length === 1 ? null : "Not one byte.";
}

/** A store in memory that keeps the last bytes of each address. */
function memory(): IAutoMovieCompilerStorage & { readonly kept: Map<string, IAutoMovieCompilerStorage.IStored> } {
  const kept: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  let writes: number = 0;
  return {
    kept,
    async read(address): Promise<IAutoMovieCompilerStorage.IStored | null> { return kept.get(address) ?? null; },
    async store({ address, bytes, expected }): Promise<boolean> {
      assert.equal(expected, kept.get(address)?.generation ?? null);
      kept.set(address, { generation: String(++writes), bytes, size: bytes.length });
      return true;
    },
  };
}

test("join concurrent work and serialize one forced replacement behind ordinary work", async (): Promise<void> => {
  const enqueue: ReturnType<typeof createJobQueue> = createJobQueue(createDatabase());
  let builds: number = 0;
  const job: IAutoMovieCompilerJobRequest = {
    name: "toy", identity: "one", sdkIdentity: "sdk", maximumBytes: 1, verify: oneByte, storage: memory(),
    async run(): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
      return { identity: "one", bytes: new Uint8Array([++builds]) };
    },
  };
  const replacement: IAutoMovieCompilerJobRequest = { ...job, replace: true };
  const results: Awaited<ReturnType<typeof enqueue>>[] = await Promise.all(
    [job, job, replacement, replacement, job].map((next: IAutoMovieCompilerJobRequest) => enqueue("", next)),
  );
  assert.equal(builds, 2);
  assert.deepEqual(results.map((item) => item.value?.bytes[0]), [1, 1, 2, 2, 2]);
  results[2]!.value!.bytes[0] = 99;
  assert.equal(results[3]!.value?.bytes[0], 2);
  assert.equal((await enqueue("", job)).value?.bytes[0], 2);
  assert.equal(builds, 2);
});

test("the store, each verifier and each caller own a copy of the job's visible part alone", async (): Promise<void> => {
  const enqueue: ReturnType<typeof createJobQueue> = createJobQueue(createDatabase());
  const made: Uint8Array = Uint8Array.of(9, 7, 9).subarray(1, 2);
  const storage: ReturnType<typeof memory> = memory();
  const seen: Uint8Array[] = [];
  const job: IAutoMovieCompilerJobRequest = {
    name: "toy", identity: "one", sdkIdentity: "sdk", maximumBytes: 1, storage,
    verify: (bytes): null => { seen.push(bytes); return null; },
    run: async (): ReturnType<IAutoMovieCompilerJobRequest["run"]> => ({ identity: "one", bytes: made }),
  };
  const results: Awaited<ReturnType<typeof enqueue>>[] = await Promise.all([job, job].map((next) => enqueue("", next)));
  results.push(await enqueue("", job));
  const stored: Uint8Array = [...storage.kept.values()][0]!.bytes;
  assert.equal(seen.length, 2);
  const given: readonly Uint8Array[] = [stored, ...seen, ...results.map(({ value }) => value!.bytes)];
  assert.ok(given.every((bytes) => bytes[0] === 7 && bytes.buffer.byteLength === 1));
  assert.equal(new Set([made, ...given].map(({ buffer }) => buffer)).size, 7);
  // A store that writes into its own buffer reaches nobody who was answered.
  stored[0] = 1;
  assert.ok(given.slice(1).every((bytes) => bytes[0] === 7));
  assert.equal(made[0], 7);
});

test("a verification that throws releases one queued replacement without retrying the failed job", async (): Promise<void> => {
  const enqueue: ReturnType<typeof createJobQueue> = createJobQueue(createDatabase());
  const failure: Error = new Error("decoder failed");
  const events: string[] = [];
  const job: IAutoMovieCompilerJobRequest = {
    name: "toy", identity: "one", sdkIdentity: "sdk", maximumBytes: 1,
    verify(): never {
      events.push("reject");
      throw failure;
    },
    storage: {
      async read(): Promise<null> {
        events.push("read");
        return null;
      },
      async store(): Promise<boolean> {
        events.push("store");
        return true;
      },
    },
    async run(): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
      events.push("build");
      return { identity: "one", bytes: new Uint8Array([1]) };
    },
  };
  const first: ReturnType<typeof enqueue> = enqueue("", job);
  const next: ReturnType<typeof enqueue> = enqueue("", { ...job, replace: true, verify: () => null });
  await assert.rejects(first, (error: unknown) => error === failure);
  assert.ok((await next).success);
  assert.deepEqual(events, ["read", "build", "reject", "read", "build", "store"]);
});

interface IRefused {
  readonly name: string;
  readonly kind: IAutoMovieCompilerJobRequest.FindingKind;
  readonly request?: Partial<IAutoMovieCompilerJobRequest>;
  readonly result?: IAutoMovieCompilerJobRequest.IResult | IAutoMovieCompilerJobRequest.IFailure;
  readonly reason?: string;
  readonly runs?: number;
}

test.each<IRefused>([
  { name: "too long", kind: "result", request: { maximumBytes: 0 } },
  { name: "no byte limit", kind: "result", request: { maximumBytes: -1 }, runs: 0 },
  { name: "of other inputs", kind: "result", result: { identity: "other", bytes: new Uint8Array([1]) } },
  { name: "refused", kind: "result", request: { verify: (): string => "Damaged." }, reason: "Damaged." },
  { name: "failed", kind: "run", result: { stage: "any step", message: "gone" }, reason: "any step: gone" },
])("a result that is $name is told and not stored", async (example: IRefused): Promise<void> => {
  const storage: ReturnType<typeof memory> = memory();
  let runs: number = 0;
  const result: Awaited<ReturnType<ReturnType<typeof createJobQueue>>> = await createJobQueue(createDatabase())("", {
    name: "toy", identity: "one", sdkIdentity: "sdk", maximumBytes: 1, verify: oneByte, storage,
    async run(): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
      ++runs;
      return example.result ?? { identity: "one", bytes: new Uint8Array([1]) };
    },
    ...example.request,
  });
  assert.ok(!result.success);
  assert.equal(result.errors[0].kind, example.kind);
  assert.deepEqual(result.errors[0].segments, ["toy"]);
  if (example.reason !== undefined) assert.equal(result.errors[0].reason, example.reason);
  assert.equal(runs, example.runs ?? 1);
  assert.equal(storage.kept.size, 0);
});

test("an edit of another entry leaves a job alone, and an edit of its own or closing the session stops it", async (): Promise<void> => {
  for (const event of ["other", "own", "close"] as const) {
    const stops: boolean = event !== "other";
    const db: IDatabase = createDatabase();
    const storage: ReturnType<typeof memory> = memory();
    const result: Awaited<ReturnType<ReturnType<typeof createJobQueue>>> = await createJobQueue(db)("", {
      name: "toy", identity: "one", sdkIdentity: "sdk", maximumBytes: 1, verify: oneByte, storage,
      async run(signal: AbortSignal): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
        if (event === "close") db.close();
        else db.submit(event === "own" ? "" : "other", [sequence("changed")]);
        assert.equal(signal.aborted, stops);
        return { identity: "one", bytes: new Uint8Array([1]) };
      },
    });
    assert.equal(result.success, !stops);
    if (!result.success) assert.deepEqual([result.errors[0].kind, result.errors[0].reason], ["stale",
      event === "own" ? "The entry changed while the job was running." : "The session closed."]);
    assert.equal(storage.kept.size, stops ? 0 : 1);
  }
});

test("another name and another SDK have results of their own, and damaged bytes are made again", async (): Promise<void> => {
  const enqueue: ReturnType<typeof createJobQueue> = createJobQueue(createDatabase());
  const storage: ReturnType<typeof memory> = memory();
  let builds: number = 0;
  const job: IAutoMovieCompilerJobRequest = {
    name: "toy", identity: "one", sdkIdentity: "first", maximumBytes: 1, verify: oneByte, storage,
    async run(): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
      return { identity: "one", bytes: new Uint8Array([++builds]) };
    },
  };
  const jobs: readonly IAutoMovieCompilerJobRequest[] = [job, { ...job, sdkIdentity: "second" }, { ...job, name: "other" }, job];
  const results: Awaited<ReturnType<typeof enqueue>>[] = await Promise.all(jobs.map((request) => enqueue("", request)));
  assert.deepEqual(results.map(({ value }) => value?.bytes[0]), [1, 2, 3, 1]);
  assert.equal(storage.kept.size, 3);
  for (const [address, item] of storage.kept) storage.kept.set(address, { ...item, bytes: new Uint8Array(2), size: 2 });
  assert.equal((await enqueue("", { ...job, maximumBytes: 2 })).value?.bytes[0], 4);
  assert.equal(builds, 4);
});

test("emits typed storage warnings naming refused stored size or verification failure on rebuild", async (): Promise<void> => {
  const enqueue: ReturnType<typeof createJobQueue> = createJobQueue(createDatabase());
  const storage: ReturnType<typeof memory> = memory();
  let builds: number = 0;
  const base: IAutoMovieCompilerJobRequest = {
    name: "toy",
    identity: "one",
    sdkIdentity: "sdk",
    maximumBytes: 2,
    verify: oneByte,
    storage,
    async run(): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
      return { identity: "one", bytes: new Uint8Array([++builds]) };
    },
  };
  const seeded = await enqueue("", base);
  assert.ok(seeded.success && seeded.warnings === undefined);
  const [address, entry] = [...storage.kept.entries()][0]!;

  // 1. Mismatched stored metadata size vs actual byte length.
  storage.kept.set(address, { ...entry, size: 5, bytes: new Uint8Array([9, 8]) });
  const sizeMismatch = await enqueue("", base);
  assert.ok(sizeMismatch.success);
  assert.equal(sizeMismatch.value.bytes[0], 2);
  assert.equal(sizeMismatch.warnings?.length, 1);
  assert.deepEqual(
    [sizeMismatch.warnings![0]!.kind, sizeMismatch.warnings![0]!.severity, sizeMismatch.warnings![0]!.segments],
    ["storage", "warning", ["toy"]],
  );
  assert.match(sizeMismatch.warnings![0]!.reason, /5.*2/);

  // 2. Stored size exceeding maximumBytes.
  const latestEntry = storage.kept.get(address)!;
  storage.kept.set(address, { ...latestEntry, size: 4, bytes: new Uint8Array([1, 2, 3, 4]) });
  const oversized = await enqueue("", base);
  assert.ok(oversized.success);
  assert.equal(oversized.value.bytes[0], 3);
  assert.equal(oversized.warnings?.length, 1);
  assert.equal(oversized.warnings![0]!.kind, "storage");
  assert.equal(oversized.warnings![0]!.severity, "warning");
  assert.match(oversized.warnings![0]!.reason, /4.*2/);

  // 3. Stored bytes refused by verify preserves exact refusal text and isolates warnings across shared callers.
  const refusalText: string = "Checksum header mismatch at byte 0.";
  const afterOversized = storage.kept.get(address)!;
  storage.kept.set(address, { ...afterOversized, size: 1, bytes: new Uint8Array([77]) });
  const strictVerify = (bytes: Uint8Array): string | null =>
    bytes[0] === 77 ? refusalText : null;
  const strictJob: IAutoMovieCompilerJobRequest = { ...base, verify: strictVerify };
  const [first, shared] = await Promise.all([enqueue("", strictJob), enqueue("", strictJob)]);
  assert.ok(first.success && shared.success);
  assert.equal(first.value.bytes[0], 4);
  assert.equal(shared.value.bytes[0], 4);
  assert.equal(first.warnings?.length, 1);
  assert.equal(first.warnings![0]!.kind, "storage");
  assert.equal(first.warnings![0]!.severity, "warning");
  assert.ok(first.warnings![0]!.reason.includes(refusalText));
  assert.deepEqual(shared.warnings, first.warnings);
  assert.notEqual(shared.warnings, first.warnings);

  // 4. Stored verification refusal followed by a failed rebuild still carries the storage warning.
  const afterRefusal = storage.kept.get(address)!;
  storage.kept.set(address, { ...afterRefusal, size: 1, bytes: new Uint8Array([77]) });
  const failedRebuild = await enqueue("", {
    ...strictJob,
    run: async () => ({ stage: "encode", message: "encoder crashed" }),
  });
  assert.ok(!failedRebuild.success);
  assert.equal(failedRebuild.errors[0]!.kind, "run");
  assert.equal(failedRebuild.warnings?.length, 1);
  assert.equal(failedRebuild.warnings![0]!.kind, "storage");
  assert.ok(failedRebuild.warnings![0]!.reason.includes(refusalText));

  // 5. Explicit replace: true bypasses stored bytes without emitting a storage warning.
  const replaced = await enqueue("", { ...base, replace: true });
  assert.ok(replaced.success);
  assert.equal(replaced.warnings, undefined);
});

test("isolates proof bytes from mutating verifiers and refuses mismatched proofs across reordered tracks (#8028)", async (): Promise<void> => {
  const enqueue: ReturnType<typeof createJobQueue> = createJobQueue(createDatabase());
  const storage: ReturnType<typeof memory> = memory();
  const trackAOriginal = new Uint8Array([10, 20, 30, 40]);
  const trackBOriginal = new Uint8Array([90, 80, 70, 60]);

  let releaseA!: () => void;
  const holdA = new Promise<void>((resolve) => {
    releaseA = resolve;
  });
  let runsA: number = 0;
  let runsB: number = 0;
  const mutatingVerify = (bytes: Uint8Array): string | null => {
    const valid: boolean = bytes.length === 4 && (bytes[0] === 10 || bytes[0] === 90);
    // Mutate the received buffer aggressively to prove defensive isolation.
    bytes.fill(0xff);
    return valid ? null : "Mismatched track proof byte 0";
  };
  const strictRefusingVerify = (bytes: Uint8Array): string | null => {
    const first: number | undefined = bytes[0];
    bytes[0] = 0xaa;
    return first === 99 ? null : "Mismatched proof signature for track A";
  };

  // Start track B and track A in reordered order with two distinct verifiers joining track A.
  const runB = enqueue("", {
    name: "track-b",
    identity: "id-b",
    sdkIdentity: "sdk",
    maximumBytes: 16,
    storage,
    verify: mutatingVerify,
    async run() {
      ++runsB;
      const emitted = new Uint8Array(trackBOriginal);
      return { identity: "id-b", bytes: emitted };
    },
  });
  const sharedRunA = async () => {
    ++runsA;
    await holdA;
    const emitted = new Uint8Array(trackAOriginal);
    return { identity: "id-a", bytes: emitted };
  };
  const callA1 = enqueue("", {
    name: "track-a",
    identity: "id-a",
    sdkIdentity: "sdk",
    maximumBytes: 16,
    storage,
    verify: mutatingVerify,
    run: sharedRunA,
  });
  const callA2 = enqueue("", {
    name: "track-a",
    identity: "id-a",
    sdkIdentity: "sdk",
    maximumBytes: 16,
    storage,
    verify: strictRefusingVerify,
    run: sharedRunA,
  });
  releaseA();

  const [resB, resA1, resA2] = await Promise.all([runB, callA1, callA2]);
  assert.equal(runsA, 1);
  assert.equal(runsB, 1);
  assert.ok(resB.success);
  assert.ok(resA1.success);
  assert.equal(resA2.success, false);
  assert.equal(resA2.errors[0]?.kind, "result");
  assert.match(resA2.errors[0]!.reason, /Mismatched proof signature/);
  // Independent original bytes and exact track order preserved despite verifier mutations.
  assert.deepEqual([...resB.value.bytes], [...trackBOriginal]);
  assert.deepEqual([...resA1.value.bytes], [...trackAOriginal]);

  // Caller mutating its own handed-out buffer does not corrupt subsequent stored reads.
  resA1.value.bytes.fill(0);
  const rereadA = await enqueue("", {
    name: "track-a",
    identity: "id-a",
    sdkIdentity: "sdk",
    maximumBytes: 16,
    storage,
    verify: mutatingVerify,
    run: sharedRunA,
  });
  assert.ok(rereadA.success);
  assert.equal(runsA, 1);
  assert.deepEqual([...rereadA.value.bytes], [...trackAOriginal]);
});
