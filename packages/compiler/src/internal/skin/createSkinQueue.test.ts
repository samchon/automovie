import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCompilerStorage } from "../../session";
import type { IDatabase } from "../records/IDatabase";
import { createDatabase } from "../records/createDatabase";
import { program } from "../test/program";
import type { ISkinJob } from "./ISkinJob";
import { createSkinQueue } from "./createSkinQueue";

test("join concurrent work and serialize one forced replacement behind ordinary work", async (): Promise<void> => {
  const db: IDatabase = createDatabase();
  const enqueue: ReturnType<typeof createSkinQueue> = createSkinQueue(db);
  let stored: IAutoMovieCompilerStorage.IStored | null = null;
  let builds: number = 0;
  const job: ISkinJob = {
    identity: "one", sdkIdentity: "sdk", maximumBytes: 1,
    verifyInput: (): boolean => true,
    verifyOutput: (bytes: Uint8Array): boolean => bytes.length === 1,
    storage: {
      async read(): Promise<IAutoMovieCompilerStorage.IStored | null> { return stored; },
      async store(write: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
        assert.equal(write.expected, stored?.generation ?? null);
        stored = { generation: String(builds), bytes: write.bytes, size: write.bytes.length };
        return true;
      },
    },
    async run(): ReturnType<ISkinJob["run"]> {
      return { identity: "one", archive: new Uint8Array([++builds]) };
    },
  };
  const replacement: ISkinJob = { ...job, replace: true };
  const results: Awaited<ReturnType<typeof enqueue>>[] = await Promise.all(
    [job, job, replacement, replacement, job].map((next: ISkinJob) => enqueue("", next)),
  );
  assert.equal(builds, 2);
  assert.deepEqual(results.map((item) => item.value?.archive[0]), [1, 1, 2, 2, 2]);
  results[2].value!.archive[0] = 99;
  assert.equal(results[3].value?.archive[0], 2);
  assert.equal((await enqueue("", job)).value?.archive[0], 2);
  assert.equal(builds, 2);
});

test("a rejected verification releases one queued replacement without retrying the failed job", async (): Promise<void> => {
  const enqueue = createSkinQueue(createDatabase());
  const failure = new Error("archive decoder failed");
  const events: string[] = [];
  const job: ISkinJob = {
    identity: "one", sdkIdentity: "sdk", maximumBytes: 1,
    verifyInput: () => true,
    verifyOutput: () => {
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
    async run(): ReturnType<ISkinJob["run"]> {
      events.push("build");
      return { identity: "one", archive: new Uint8Array([1]) };
    },
  };
  const first = enqueue("", job);
  const next = enqueue("", { ...job, replace: true, verifyOutput: () => true });
  await assert.rejects(first, (error: unknown) => error === failure);
  assert.ok((await next).success);
  assert.deepEqual(events, ["read", "build", "reject", "read", "build", "store"]);
});

test("refuse invalid input and child output, stop on close and discard stale work", async (): Promise<void> => {
  for (const condition of ["input", "limit", "child", "edit", "close", "report", "exit", "timeout", "spawn", "build"] as const) {
    const db: IDatabase = createDatabase();
    const enqueue: ReturnType<typeof createSkinQueue> = createSkinQueue(db);
    let runs: number = 0;
    let writes: number = 0;
    const result: Awaited<ReturnType<typeof enqueue>> = await enqueue("", {
      identity: "one", sdkIdentity: "sdk", maximumBytes: condition === "limit" ? 0 : 1,
      verifyInput: (): boolean => condition !== "input",
      verifyOutput: (bytes: Uint8Array): boolean => condition === "edit"
        ? bytes.length === 1 : assert.fail("oversized or mismatched data reached the decoder"),
      storage: {
        async read(): Promise<null> { return null; },
        async store(): Promise<boolean> { ++writes; return true; },
      },
      async run(signal: AbortSignal): ReturnType<ISkinJob["run"]> {
        ++runs;
        if (condition === "edit") db.submit("", [program("changed")]);
        if (condition === "close") {
          db.close();
          assert.ok(signal.aborted);
        }
        if (condition === "report" || condition === "exit" || condition === "timeout"
            || condition === "spawn" || condition === "build")
          return { type: condition, message: "child failed" };
        return { identity: condition === "child" ? "other" : "one", archive: new Uint8Array([1]) };
      },
    });
    if (condition === "edit") {
      // Unrelated entry edits never invalidate a content-addressed skin job.
      assert.ok(result.success);
      assert.equal(result.value.archive[0], 1);
      assert.equal(runs, 1);
      assert.equal(writes, 1);
      continue;
    }
    assert.ok(!result.success);
    assert.equal(result.errors[0].kind, condition === "close" ? "stale"
      : condition === "input" || condition === "limit" || condition === "child" ? "archive" : condition);
    assert.equal(runs, condition === "input" ? 0 : 1);
    assert.equal(writes, 0);
  }
});

test("an SDK edit separates concurrent work and stored archives without changing the envelope", async () => {
  const enqueue = createSkinQueue(createDatabase());
  const stored = new Map<string, IAutoMovieCompilerStorage.IStored>();
  let builds = 0;
  const job: ISkinJob = {
    identity: "one", sdkIdentity: "first", maximumBytes: 1,
    verifyInput: () => true,
    verifyOutput: (bytes) => bytes.length === 1,
    storage: {
      async read(address) { return stored.get(address) ?? null; },
      async store({ address, bytes }) {
        assert.ok(!stored.has(address));
        stored.set(address, { bytes, size: bytes.length, generation: address });
        return true;
      },
    },
    async run() { return { identity: "one", archive: new Uint8Array([++builds]) }; },
  };
  const edited = { ...job, sdkIdentity: "second" };
  const results = await Promise.all([job, edited, job].map((request) => enqueue("", request)));
  assert.deepEqual(results.map(({ value }) => value?.archive[0]), [1, 2, 1]);
  assert.equal((await enqueue("", edited)).value?.archive[0], 2);
  assert.equal((await enqueue("", job)).value?.identity, "one");
  assert.equal(builds, 2);
});
