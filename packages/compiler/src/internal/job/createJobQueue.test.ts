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

test("one array goes from the job to the verifier and the store, and each caller gets a copy of its own part", async (): Promise<void> => {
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
  assert.ok([...seen, stored].every((bytes) => bytes === made));
  const given: readonly Uint8Array[] = results.map(({ value }) => value!.bytes);
  assert.deepEqual(given.map((bytes) => [bytes[0], bytes.buffer.byteLength]), [[7, 1], [7, 1], [7, 1]]);
  assert.equal(new Set([made, ...given]).size, 4);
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

test("an edit of the declarations leaves a job alone, and closing the session stops it", async (): Promise<void> => {
  for (const closes of [false, true]) {
    const db: IDatabase = createDatabase();
    const storage: ReturnType<typeof memory> = memory();
    const result: Awaited<ReturnType<ReturnType<typeof createJobQueue>>> = await createJobQueue(db)("", {
      name: "toy", identity: "one", sdkIdentity: "sdk", maximumBytes: 1, verify: oneByte, storage,
      async run(signal: AbortSignal): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
        if (closes) db.close();
        else db.submit("", [sequence("changed")]);
        assert.equal(signal.aborted, closes);
        return { identity: "one", bytes: new Uint8Array([1]) };
      },
    });
    assert.equal(result.success, !closes);
    if (!result.success) assert.equal(result.errors[0].kind, "stale");
    assert.equal(storage.kept.size, closes ? 0 : 1);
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
