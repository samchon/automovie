import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerStorage,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerJobRequest } from "../../session";
import { writeDigest } from "../motion-archive/writeDigest";
import { box } from "../test/box";
import { createStorage } from "../test/createStorage";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";
import { dependencyOfRecord } from "./dependencyOfRecord";
import { keepResult } from "./keepResult";
import { readArchive } from "./readArchive";
import { writeArchive } from "./writeArchive";

type Kept = Awaited<ReturnType<typeof keepResult<number, IAutoMovieCompilerFinding, null>>>;

function numberOf(context: IAutoMovieCompilerQueryContext, id: string): number {
  return Number(context.member("sequence", id)?.field("name")?.value ?? "0");
}

/**
 * One process in which `sum` reads `a` itself, `b` through `part`, and `c` that it lays over
 * the request. `reader` hands out a function over `a` and `b`, so it cannot be stored, and
 * `bare` is another one that reads `a` itself.
 */
function open(
  declarations: readonly IAutoMovieDeclaration[],
  anonymous: boolean = false,
  trial?: () => IAutoMovieCompilerJobRequest.ITrial | undefined,
): {
  readonly db: IDatabase;
  readonly runs: string[];
  readonly sum: () => number;
  readonly keep: (storage: IAutoMovieCompilerStorage, ask?: () => number) => Promise<Kept>;
  readonly readerSum: () => number;
  readonly bareSum: () => number;
} {
  const db: IDatabase = createDatabase(trial ? { trial } : {});
  const runs: string[] = [];
  assert.ok(db.submit("", declarations).success);
  const part: ReturnType<typeof query<number>> = query(db, "part", (context, id) => {
    runs.push(`part ${id}`);
    return numberOf(context, id);
  });
  const binding: IBinding = db.bind("", []);
  const total: ReturnType<typeof query<number>> = query(db, "sum", (context) => {
    runs.push("sum");
    const inner = binding({ local: sequence("c", "100") }, (seen) => ({ success: true, value: part(seen, "c") + part(seen, "b") }));
    assert.ok(inner.success);
    return numberOf(context, "a") + part(context, "b") + inner.value;
  });
  const opaque = (name: string, take: (context: IAutoMovieCompilerQueryContext) => number): (() => number) => {
    const ask = db.register<string, () => number, never>({
      name, opaque: true,
      execute(context): IAutoMovieResult<() => number, never, null> {
        runs.push(name);
        const value: number = take(context);
        return { success: true, value: () => value };
      },
    });
    return () => read(db, (context) => ask(context, { input: "" }).value!)();
  };
  const sum = (): number => read(db, (context) => total(context, ""));
  return {
    db, runs, sum,
    readerSum: opaque("reader", (context) => part(context, "a") + part(context, "b")),
    bareSum: opaque("bare", (context) => numberOf(context, "a")),
    keep: (storage, ask = sum) => keepResult<number, IAutoMovieCompilerFinding, null>({
      store: db.store, entry: "", segments: [], look: () => db.snapshot("") ?? null, storage,
      identity: anonymous ? undefined : () => ({
        productionDigest: "changes with every edit", compilerDigest: "one",
        runtime: "runtime", platform: "platform", architecture: "architecture",
      }),
      request: { key: "sum", run: () => ({ success: true, value: ask() }) },
    }),
  };
}

const DECLARED: readonly IAutoMovieDeclaration[] = [sequence("a", "1"), sequence("b", "2"), sequence("other", "9")];

test.each([[4, false], [8, false], [4, true], [8, true]] as const)(
  "sealing a chain of %i dependencies resumes each parent once (input edge %s)", (count, tracked) => {
    const trial = AutoMovieCompiler.createJobTrial();
    let onVisit: (() => void) | undefined;
    const measured: IAutoMovieCompilerJobRequest.ITrial = {
      ...trial,
      debit(resource, amount) {
        if (resource === "dependencies") onVisit?.();
        return trial.debit(resource, amount);
      },
    };
    const db = createDatabase({ trial: () => measured });
    try {
      let ask = query<number>(db, "root", (context) =>
        tracked && context.member("sequence", "absent") ? 0 : 1);
      for (let i = 0; i < count; ++i) {
        const previous = ask;
        ask = query(db, "next" + i, (context, id) => previous(context, id) + 1);
      }
      assert.equal(read(db, (context) => ask(context, "")), count + 1);
      const root = [...db.store.records.values()].find((row) => row.query.name === "next" + (count - 1));
      assert.ok(root);
      read(db, () => {
        const before = trial.usage().spent.dependencies;
        onVisit = () => assert.equal(root.depCache, undefined);
        const first = dependencyOfRecord(db.store, root);
        onVisit = undefined;
        assert.ok(first.complete);
        assert.equal(root.depCache?.digest, first.digest);
        // N links, N + 1 finished records and, for a tracked chain, one presence read.
        const expected = count + count + 1 + Number(tracked);
        assert.equal(trial.usage().spent.dependencies - before, expected);
        assert.deepEqual(dependencyOfRecord(db.store, root), first);
        assert.equal(trial.usage().spent.dependencies - before, expected);
        return true;
      });
    } finally {
      db.close();
    }
  },
);

test("a refused envelope charges the fallback before a thrown reader and never publishes", async () => {
  const storage = await made();
  const [stored] = storage.objects.values();
  stored!.bytes[0]! ^= 1;
  const trial = AutoMovieCompiler.createJobTrial({ attempts: 0 });
  const session = open(DECLARED, false, () => trial);
  try {
    await assert.rejects(session.keep(storage, () => {
      const { spent, exceeded } = trial.usage();
      assert.deepEqual([spent.attempts, spent.fallbacks, exceeded], [1, 1, "attempts"]);
      throw new Error("failed rebuild");
    }), /failed rebuild/);
    const { spent, live, reserved } = trial.usage();
    assert.deepEqual([spent.fallbacks, spent.publications, live, reserved], [1, 0, 0, 0]);
  } finally {
    session.db.close();
  }
});

test.each([false, true])("refusing a saved answer charges one fallback with a warm session (%s)", async (warm) => {
  const storage = await made();
  const [address, original] = [...storage.objects][0]!;
  const rows = readArchive(original.bytes);
  const corrupt = writeArchive(rows.map((row) => ({ ...row, answer: Uint8Array.of(255) })));
  storage.objects.set(address, { ...original, size: corrupt.length, bytes: corrupt });
  let trial: IAutoMovieCompilerJobRequest.ITrial | undefined;
  const session = open(DECLARED, false, () => trial);
  try {
    if (warm) assert.equal(session.sum(), 105);
    trial = AutoMovieCompiler.createJobTrial();
    const actual = await session.keep(storage);
    assert.ok(actual.success);
    assert.deepEqual([actual.value.type, actual.value.value], ["rebuilt", 105]);
    assert.deepEqual(storage.objects.get(address)!.bytes, original.bytes);
    const { spent, live } = trial.usage();
    assert.deepEqual([spent.attempts, spent.fallbacks, spent.publications, live], [warm ? 1 : 2, 1, 1, 0]);
    trial = AutoMovieCompiler.createJobTrial({ attempts: 0 });
    accept(await session.keep(storage), "restored", 105);
    assert.equal(trial.usage().spent.fallbacks, 0);
    assert.equal(trial.usage().exceeded, null);
  } finally {
    session.db.close();
  }
});

test("one archive trial covers cold publication, restore, warm verification and damaged input", async () => {
  const storage = createStorage();
  const fresh = createStorage();
  const plain = open(DECLARED);
  try {
    accept(await plain.keep(fresh), "rebuilt", 105);
  } finally {
    plain.db.close();
  }
  const [address, expected] = [...fresh.objects][0]!;
  let trial = AutoMovieCompiler.createJobTrial({ traversed: 0 });
  const original = open(DECLARED, false, () => trial);
  try {
    accept(await original.keep(storage), "rebuilt", 105);
    assert.deepEqual(storage.objects.get(address)!.bytes, expected.bytes);
    const cold = trial.usage();
    assert.equal(cold.live, 0);
    assert.equal(cold.exceeded, "traversed");
    assert.ok(cold.peak.live >= 2 * expected.size - 32);
    assert.deepEqual([cold.spent.publications, cold.spent.reads], [1, 1]);
    trial = AutoMovieCompiler.createJobTrial();
    accept(await original.keep(storage), "restored", 105);
    assert.equal(trial.usage().spent.publications, 0);
    assert.ok(trial.usage().spent.verifications >= 2);
    assert.equal(trial.usage().live, 0);
  } finally {
    original.db.close();
  }
  const session = open(DECLARED, false, () => trial);
  try {
    trial = AutoMovieCompiler.createJobTrial();
    accept(await session.keep(storage), "restored", 105);
    assert.deepEqual(session.runs, []);
    assert.ok(trial.usage().spent.attempts > 0);
    assert.ok(trial.usage().peak.live >= 2 * expected.size);
    assert.equal(trial.usage().live, 0);
    storage.objects.get(address)!.bytes[0]! ^= 1;
    trial = AutoMovieCompiler.createJobTrial();
    const rebuilt = await session.keep(storage);
    assert.ok(rebuilt.success);
    assert.deepEqual([rebuilt.value.type, rebuilt.value.value], ["rebuilt", 105]);
    assert.deepEqual(rebuilt.warnings?.map(({ kind }) => kind), ["storage"]);
    assert.deepEqual(storage.objects.get(address)!.bytes, expected.bytes);
    const { spent, live } = trial.usage();
    assert.deepEqual([spent.fallbacks, spent.publications, live], [1, 1, 0]);
    trial = AutoMovieCompiler.createJobTrial();
    await assert.rejects(session.keep(storage, () => { throw new Error("reader failed"); }), /reader failed/u);
    assert.equal(trial.usage().live, 0);
    assert.equal(trial.usage().spent.publications, 0);
  } finally {
    session.db.close();
  }
});

test.each([true, false])("a failed archive read preserves the caller's trial selection (%s)", async (measured) => {
  const owner = AutoMovieCompiler.createJobTrial();
  const other = AutoMovieCompiler.createJobTrial();
  let active = measured ? owner : undefined;
  const session = open(DECLARED, false, () => active);
  try {
    const before = owner.usage();
    const result = await session.keep({
      ...createStorage(),
      async read() {
        active = other;
        throw new Error("unavailable");
      },
    });
    assert.ok(result.success);
    assert.equal(result.value.value, 105);
    assert.deepEqual(result.warnings?.map(({ kind }) => kind), ["storage"]);
    assert.equal(other.usage().spent.operations, 0);
    if (measured) {
      assert.ok(owner.usage().spent.dependencies > before.spent.dependencies);
      assert.equal(owner.usage().spent.fallbacks, 1);
      assert.equal(owner.usage().spent.publications, 0);
    } else assert.deepEqual(owner.usage(), before);
    assert.equal(session.sum(), 105);
    assert.ok(other.usage().spent.operations > 0);
  } finally {
    session.db.close();
  }
});

test("the selected trial owns the pending archive until stale publication settles", async () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const other = AutoMovieCompiler.createJobTrial();
  let active = trial;
  const session = open(DECLARED, false, () => active);
  const storage = createStorage();
  let length = 0;
  let enter!: () => void;
  let finish!: () => void;
  const reached = new Promise<void>((resolve) => { enter = resolve; });
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  try {
    const answer = session.keep({
      ...storage,
      async read() {
        active = other;
        return null;
      },
      async store({ bytes }) {
        length = bytes.byteLength;
        enter();
        await pending;
        return false;
      },
    });
    await reached;
    assert.ok(length > 32 && trial.usage().live >= length);
    assert.equal(other.usage().spent.operations, 0);
    assert.ok(session.db.submit("", [sequence("a", "3")]).success);
    finish();
    const result = await answer;
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind }) => kind), ["stale"]);
    assert.deepEqual(result.warnings?.map(({ kind }) => kind), ["storage"]);
    assert.equal(trial.usage().live, 0);
    assert.equal(other.usage().spent.publications, 0);
  } finally {
    finish();
    session.db.close();
  }
});

function accept(kept: Kept, type: "restored" | "rebuilt", value: number): void {
  assert.ok(kept.success);
  assert.deepEqual(kept.warnings ?? [], []);
  assert.deepEqual([kept.value.type, kept.value.value], [type, value]);
}

/** A storage into which an earlier process wrote its sum: 1 and 2, and 100 and 2 under the inline declaration. */
async function made(declarations: readonly IAutoMovieDeclaration[] = DECLARED, value: number = 105): Promise<ReturnType<typeof createStorage>> {
  const storage: ReturnType<typeof createStorage> = createStorage();
  const session = open(declarations);
  try {
    accept(await session.keep(storage), "rebuilt", value);
    return storage;
  } finally {
    session.db.close();
  }
}

test("portable results follow provider versions and retain the requested operation", async () => {
  const storage = createStorage();
  const runs: number[] = [];
  async function take(version: string | undefined, current: number): Promise<Kept> {
    const db = createDatabase({ generators: [{
      ...(version !== undefined && { version }),
      products: {},
      install() { throw new Error("Unexpected model installation"); },
    }] });
    try {
      const product = query(db, "product", () => {
        runs.push(current);
        return current;
      });
      const request = {
        key: "product",
        run: () => ({ success: true as const, value: read(db, (context) => product(context, "same")) }),
      };
      const pending = keepResult<number, IAutoMovieCompilerFinding, null>({
        store: db.store, entry: "", segments: [], look: () => db.snapshot("") ?? null, storage,
        identity: () => ({
          productionDigest: "same", compilerDigest: "same", runtime: "node", platform: "test", architecture: "test",
        }),
        request,
      });
      request.run = () => ({ success: true, value: -1 });
      return await pending;
    } finally {
      db.close();
    }
  }
  accept(await take("one", 1), "rebuilt", 1);
  accept(await take("two", 2), "rebuilt", 2);
  accept(await take("one", 1), "restored", 1);
  assert.equal(storage.objects.size, 2);
  assert.deepEqual(storage.calls, ["read", "store", "read", "store", "read"]);
  for (const version of [undefined, ""]) {
    const local = await take(version, 3);
    assert.ok(local.success);
    assert.deepEqual([local.value.type, local.value.value, local.value.size], ["rebuilt", 3, 0]);
    assert.deepEqual(local.warnings?.map(({ kind }) => kind), ["storage"]);
  }
  assert.deepEqual(storage.calls, ["read", "store", "read", "store", "read"]);
  assert.deepEqual(runs, [1, 2, 3, 3]);
});

describe("A result that another process kept", (): void => {
  test("flattened archive reads cannot certify the original computation graph", async () => {
    const storage = await made();
    const session = open(DECLARED);
    try {
      accept(await session.keep(storage), "restored", 105);
      assert.deepEqual(session.runs, []);
      const reused = session.db.bind("", []).trace(session.sum);
      assert.equal(reused.value, 105);
      assert.deepEqual(session.runs, []);
      assert.deepEqual(reused.dependency, { complete: false, digest: null });
    } finally {
      session.db.close();
    }
  });

  test.each([4, 8])("restoring %i rows reads their shared path once and encodes only a new answer", async (count) => {
    const storage = createStorage();
    const run = async (length: number, mass: number) => {
      const session = open([{ ...box(), parts: [{ ...box().parts[0]!, mass }] }]);
      try {
        const adjusted = query(session.db, "mass", (context, id) => {
          const value = context.member("model", "box")!.child("parts")!.child(0)!.child("mass")!.value;
          assert.ok(typeof value === "number");
          return value + 1000 + Number(id);
        });
        return await session.keep(storage, () => read(session.db, (context) => {
          let sum = 0;
          for (let i = 0; i < length; ++i) sum += adjusted(context, String(i));
          return sum;
        }));
      } finally {
        session.db.close();
      }
    };
    const sum = (n: number, mass: number) => n * (mass + 1000) + n * (n - 1) / 2;
    accept(await run(count, 24.5), "rebuilt", sum(count, 24.5));
    const subarray = Uint8Array.prototype.subarray;
    let answers: number = 0;
    let paths: number = 0;
    const spy = vi.spyOn(Uint8Array.prototype, "subarray").mockImplementation(function (
      this: Uint8Array,
      begin?: number,
      end?: number,
    ): Uint8Array<ArrayBuffer> {
      const slice: Uint8Array = subarray.call(this, begin, end);
      if (begin === 0 && end !== undefined && end > 0 && end < this.length) {
        try {
          const decoded: unknown = AutoMovieGeometryPlainContentOperations.decodePlainContent(slice);
          if (decoded === 24.5) {
            ++paths;
          } else if (
            decoded !== null &&
            typeof decoded === "object" &&
            !Array.isArray(decoded) &&
            "success" in decoded &&
            "value" in decoded &&
            typeof (decoded as { readonly value?: unknown }).value === "number" &&
            (decoded as { readonly value: number }).value >= 1024.5 &&
            (decoded as { readonly value: number }).value <= 1024.5 + count
          ) {
            ++answers;
          }
        } catch {
          // Non-framed slices (for example raw binary payloads) are ignored.
        }
      }
      return slice as Uint8Array<ArrayBuffer>;
    });
    try {
      accept(await run(count + 1, 24.5), "rebuilt", sum(count + 1, 24.5));
      // Once for the restored path and once for the new row's own read.
      assert.deepEqual({ answers, paths }, { answers: 1, paths: 2 });
    } finally {
      spy.mockRestore();
    }
    accept(await run(count + 1, 24.5), "restored", sum(count + 1, 24.5));
    accept(await run(count + 1, 30), "rebuilt", sum(count + 1, 30));
  });

  test("a host reusing its read object cannot change the generation of a pending replacement", async () => {
    const storage = await made();
    const [address, current] = [...storage.objects][0]!;
    const winning = await made([sequence("a", "3"), ...DECLARED.slice(1)], 107);
    const newer = { ...winning.objects.get(address)!, generation: "next" };
    const losing = open([sequence("a", "2"), ...DECLARED.slice(1)]);
    const restored = open([sequence("a", "3"), ...DECLARED.slice(1)]);
    try {
      const result = await losing.keep(storage, () => {
        Object.assign(current, newer);
        return losing.sum();
      });
      assert.ok(result.success);
      assert.deepEqual([result.value.value, result.value.size], [106, 0]);
      assert.deepEqual(result.warnings?.map(({ kind }) => kind), ["storage"]);
      assert.equal(storage.objects.get(address), current);
      accept(await restored.keep(storage), "restored", 107);
      assert.deepEqual(restored.runs, []);
    } finally {
      losing.db.close();
      restored.db.close();
    }
  });

  test("a replacement compares the observed generation and leaves a newer writer intact", async () => {
    const storage = await made();
    const [address, first] = [...storage.objects][0]!;
    const losing = open([sequence("a", "2"), ...DECLARED.slice(1)]);
    const changed = [sequence("a", "3"), ...DECLARED.slice(1)];
    const winner = open(changed);
    const restored = open(changed);
    try {
      const result = await losing.keep({
        read: storage.read,
        async store(request) {
          assert.equal(request.expected, first.generation);
          accept(await winner.keep(storage), "rebuilt", 107);
          return storage.store(request);
        },
      });
      assert.ok(result.success);
      assert.deepEqual([result.value.type, result.value.value, result.value.size], ["rebuilt", 106, 0]);
      assert.deepEqual(result.warnings?.map(({ kind }) => kind), ["storage"]);
      assert.notEqual(storage.objects.get(address)?.generation, first.generation);
      accept(await restored.keep(storage), "restored", 107);
      assert.deepEqual(restored.runs, []);
    } finally {
      losing.db.close();
      winner.db.close();
      restored.db.close();
    }
  });

  test("rests on every place in the declarations once, and on none that a computation laid over them", async (): Promise<void> => {
    const rows = [...(await made()).objects.values()].flatMap(({ bytes }) => readArchive(bytes));
    // What `sum` asked on its way stands in its own answer.
    assert.deepEqual(rows.map(({ name }) => name), ["sum"]);
    const places: readonly unknown[] = rows[0]!.reads.map(({ id, path, mode, digest }) => [id, path, mode, digest !== undefined]);
    assert.deepEqual([...places].sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1), [
      ["a", ["name"], "value", true], ["a", [], "presence", true],
      ["b", ["name"], "value", true], ["b", [], "presence", true],
    ]);
  });

  test("is taken where everything it read is equal, and nothing runs until that changes", async (): Promise<void> => {
    const session: ReturnType<typeof open> = open([sequence("a", "1"), sequence("b", "2"), sequence("other", "changed")]);
    accept(await session.keep(await made()), "restored", 105);
    assert.ok(session.db.submit("", { update: [sequence("other", "again")] }).success);
    assert.equal(session.sum(), 105);
    assert.equal(session.runs.length, 0);
    assert.ok(session.db.submit("", { update: [sequence("b", "3")] }).success);
    assert.equal(session.sum(), 107);
    assert.ok(session.runs.includes("sum"));
  });

  test("is computed when something that it read has changed, has gone or has come", async (): Promise<void> => {
    for (const [declarations, value] of [
      [[sequence("a", "1"), sequence("b", "3")], 107], [[sequence("a", "1")], 101], [[sequence("a"), sequence("b", "2")], 104],
    ] as const) {
      const session: ReturnType<typeof open> = open(declarations);
      accept(await session.keep(await made()), "rebuilt", value);
      assert.ok(session.runs.includes("sum"));
    }
    accept(await open(DECLARED).keep(await made([sequence("a", "1")], 101)), "rebuilt", 105);
  });

  test("does not take the place of an answer that this session made and that is right", async (): Promise<void> => {
    const session: ReturnType<typeof open> = open(DECLARED);
    session.sum();
    const runs: number = session.runs.length;
    accept(await session.keep(await made()), "restored", 105);
    // It still knows its parts, so an edit of `a` computes the sum alone.
    assert.ok(session.db.submit("", { update: [sequence("a", "2")] }).success);
    assert.equal(session.sum(), 106);
    assert.deepEqual(session.runs.slice(runs), ["sum"]);
  });

  test("that cannot be stored is made again from the stored answers below it", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const first: ReturnType<typeof open> = open(DECLARED);
    accept(await first.keep(storage, first.readerSum), "rebuilt", 3);
    const next: ReturnType<typeof open> = open(DECLARED);
    accept(await next.keep(storage, next.readerSum), "restored", 3);
    assert.deepEqual(next.runs, ["reader"]);
    const edited: ReturnType<typeof open> = open([sequence("a", "1"), sequence("b", "5")]);
    accept(await edited.keep(storage, edited.readerSum), "rebuilt", 6);
    assert.deepEqual(edited.runs, ["reader", "part b"]);
  });

  test("is answered with a warning when nothing of it can be stored, or the session has no identity", async (): Promise<void> => {
    const bare: ReturnType<typeof open> = open(DECLARED);
    for (const [kept, value, calls] of [
      [(storage) => bare.keep(storage, bare.bareSum), 1, ["read"]],
      [(storage) => open(DECLARED, true).keep(storage), 105, []],
    ] as readonly (readonly [keep: (storage: IAutoMovieCompilerStorage) => Promise<Kept>, value: number, calls: readonly string[]])[]) {
      const storage: ReturnType<typeof createStorage> = createStorage();
      const result: Kept = await kept(storage);
      assert.ok(result.success);
      assert.deepEqual([result.value.type, result.value.value, result.value.size], ["rebuilt", value, 0]);
      assert.deepEqual(result.warnings?.map(({ kind, severity }) => [kind, severity]), [["storage", "warning"]]);
      assert.deepEqual(storage.calls, calls);
    }
  });

  test("leaves nothing behind when its request throws", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = await made();
    const session: ReturnType<typeof open> = open(DECLARED);
    await assert.rejects(session.keep(storage, () => { throw new Error("no answer"); }), /no answer/);
    // The stored sum is used only inside of the request that keeps it.
    assert.equal(session.sum(), 105);
    assert.ok(session.runs.includes("sum"));
    assert.deepEqual(storage.calls, ["read", "store", "read"]);
  });

  test("handles two-writer controlled-promise race with matching generation, stale loser warning, close while pending, and valid-envelope malformed archive rebuild & repair (Item 16)", async (): Promise<void> => {
    // 1. Controlled-promise two-writer race: both read generation null; writer 1 stores first, writer 2 loses CAS with warning.
    const backing = createStorage();
    const gate = (): { readonly promise: Promise<void>; readonly release: () => void } => {
      let release!: () => void;
      const promise = new Promise<void>((resolve) => {
        release = resolve;
      });
      return { promise, release };
    };
    const readGate = gate();
    const storeGate2 = gate();
    let reads: number = 0;
    const raceStorage = (writer: 1 | 2): IAutoMovieCompilerStorage => ({
      async read(address) {
        ++reads;
        if (reads === 2) readGate.release();
        await readGate.promise;
        return backing.read(address);
      },
      async store(request) {
        if (writer === 2) await storeGate2.promise;
        const ok = await backing.store(request);
        if (writer === 1) storeGate2.release();
        return ok;
      },
    });
    const w1 = open(DECLARED);
    const w2 = open(DECLARED);
    const [res1, res2] = await Promise.all([
      w1.keep(raceStorage(1)),
      w2.keep(raceStorage(2)),
    ]);
    accept(res1, "rebuilt", 105);
    assert.ok(res2.success);
    assert.equal(res2.value.type, "rebuilt");
    assert.equal(res2.value.value, 105);
    assert.deepEqual(res2.warnings?.map(({ kind, severity }) => [kind, severity]), [["storage", "warning"]]);
    w1.db.close();
    w2.db.close();

    // 2. Close while storage read is pending returns stale cleanly with no lingering records.
    const pendingGate = gate();
    const closing = open(DECLARED);
    const pending = closing.keep({
      async read(address) {
        await pendingGate.promise;
        return backing.read(address);
      },
      store: (req) => backing.store(req),
    });
    closing.db.close();
    pendingGate.release();
    const staleResult = await pending;
    assert.ok(!staleResult.success);
    assert.deepEqual(staleResult.errors.map((e) => e.kind), ["stale"]);
    assert.equal(closing.db.store.records.size, 0);

    // 3. Valid-envelope malformed archives (truncated answer bytes AND non-IAnswer decoded payload AND malformed outer row):
    // must rebuild, repair storage, and leave zero residual broken archive/record state instead of throwing.
    const validStore = await made();
    const [address, entry] = [...validStore.objects.entries()][0]!;
    const [validRow] = readArchive(entry.bytes);
    assert.ok(validRow !== undefined);
    // The row writer requires a reads array. Supply a broken row directly in a valid envelope.
    const body = AutoMovieGeometryPlainContentOperations.encodePlainContent({ format: 2, reads: [], rows: [{ name: 123 }] }).bytes;
    const malformed = new Uint8Array(32 + body.length);
    writeDigest(malformed, 0, AutoMovieGeometryPicture.digestAutoMovieBytes(body));
    malformed.set(body, 32);
    for (const poisoned of [
      writeArchive([{ ...validRow, answer: new Uint8Array([255, 255, 255]) }]),
      writeArchive([{ ...validRow, answer: AutoMovieGeometryPlainContentOperations.encodePlainContent({ notAnAnswer: 1 }).bytes }]),
      malformed,
    ]) {
      const storage = createStorage();
      storage.objects.set(address, { ...entry, bytes: poisoned, size: poisoned.length });
      const repairer = open(DECLARED);
      const repaired = await repairer.keep(storage);
      assert.ok(repaired.success);
      assert.deepEqual([repaired.value.type, repaired.value.value], ["rebuilt", 105]);
      assert.deepEqual(repaired.warnings?.map(({ kind, severity }) => [kind, severity]), [["storage", "warning"]]);
      assert.ok(repairer.runs.includes("sum"));
      assert.equal(repairer.db.store.archive, undefined);
      repairer.db.close();

      // Subsequent session restores cleanly from the repaired blob with zero runs.
      const verifier = open(DECLARED);
      accept(await verifier.keep(storage), "restored", 105);
      assert.deepEqual(verifier.runs, []);
      verifier.db.close();
    }
  });

  test.each([16, 32])("bypasses survivor work on empty use, skips hashing %i unasked rows and replaces conflicting duplicates for later cold reads (#8702)", async (count): Promise<void> => {
    const validStore = await made();
    const [address, entry] = [...validStore.objects.entries()][0]!;
    const [baseRow] = readArchive(entry.bytes);
    assert.ok(baseRow !== undefined);
    const unaskedRows = Array.from({ length: count }, (_, i) => ({
      ...baseRow,
      name: `unused.${i}`,
      version: `string:${i}`,
    }));
    const duplicateSecond = AutoMovieGeometryPlainContentOperations.encodePlainContent({ success: true, value: 999 }).bytes;
    const mixedArchive = writeArchive([
      ...unaskedRows,
      { ...baseRow, answer: AutoMovieGeometryPlainContentOperations.encodePlainContent({ success: true, value: 111 }).bytes },
      { ...baseRow, answer: duplicateSecond },
    ]);

    // Local observation boundary on this keepResult call's private archive rows only
    // (no global prototype patching and no observation spanning an await boundary).
    const observeArchivedRows = (
      db: IDatabase,
      counts: { unasked: number; asked: number },
    ): void => {
      const saved = db.store.archive?.saved;
      assert.ok(saved !== undefined);
      for (const bucket of saved.values()) {
        for (let i: number = 0; i < bucket.length; ++i) {
          const row = bucket[i]!;
          const originalReads = row.reads;
          const isUnasked: boolean = row.name.startsWith("unused.");
          Object.defineProperty(row, "reads", {
            configurable: true,
            enumerable: true,
            get() {
              if (isUnasked) ++counts.unasked;
              else ++counts.asked;
              return originalReads;
            },
          });
        }
      }
    };

    // 1. Empty-use (`asked.size === 0`): emits empty-use warning, writes nothing, size 0, zero survivor rowKey reads.
    const emptyStorage = createStorage();
    emptyStorage.objects.set(address, { ...entry, bytes: mixedArchive, size: mixedArchive.length });
    const bare = open(DECLARED);
    const emptyCounts = { unasked: 0, asked: 0 };
    try {
      const emptyRes = await bare.keep(emptyStorage, () => {
        const value: number = bare.bareSum();
        observeArchivedRows(bare.db, emptyCounts);
        return value;
      });
      assert.ok(emptyRes.success);
      assert.deepEqual([emptyRes.value.type, emptyRes.value.value, emptyRes.value.size], ["rebuilt", 1, 0]);
      assert.deepEqual(emptyRes.warnings?.map(({ kind, severity }) => [kind, severity]), [["storage", "warning"]]);
      assert.deepEqual(emptyStorage.calls, ["read"]);
      assert.deepEqual(emptyCounts, { unasked: 0, asked: 0 });
    } finally {
      bare.db.close();
    }

    // 2. Partial-use with corrupt row, distinct duplicate payloads (105 vs 999), and `count` unasked rows:
    // the conflicting answers are refused, so the sum runs again and keepResult persists what it gives (105)
    // without hashing any of the `count` unasked rows, and a second cold read restores 105 with zero runs.
    const dupStorage = createStorage();
    const sumRow = readArchive(entry.bytes).find((r) => r.name === "sum") ?? baseRow;
    const firstPayload = AutoMovieGeometryPlainContentOperations.encodePlainContent({ success: true, value: 105 }).bytes;
    const conflictingLastPayload = AutoMovieGeometryPlainContentOperations.encodePlainContent({ success: true, value: 999 }).bytes;
    const dupArchive = writeArchive([
      ...unaskedRows,
      { ...sumRow, answer: new Uint8Array([255, 255, 255]) },
      { ...sumRow, answer: firstPayload },
      { ...sumRow, answer: conflictingLastPayload },
    ]);
    dupStorage.objects.set(address, { ...entry, bytes: dupArchive, size: dupArchive.length });
    const reader = open(DECLARED);
    const secondCold = open(DECLARED);
    const pin = reader.db.pin("");
    const dupCounts = { unasked: 0, asked: 0 };
    try {
      const kept = await reader.keep(dupStorage, () => {
        observeArchivedRows(reader.db, dupCounts);
        return reader.sum();
      });
      assert.ok(kept.success);
      assert.equal(kept.value.type, "rebuilt");
      assert.equal(kept.value.value, 105);
      assert.deepEqual(kept.warnings?.map(({ kind, severity }) => [kind, severity]), [["storage", "warning"]]);
      // Zero unasked rows read by `rowKey` regardless of `count` (16 or 32);
      // positive control: each of the 3 rows in the asked `"sum"` bucket is hashed once for the whole request.
      assert.deepEqual(dupCounts, { unasked: 0, asked: 3 });
      assert.deepEqual(reader.runs.filter((name) => name === "sum"), ["sum"]);
      const rebuiltEntry = dupStorage.objects.get(address)!;
      const savedRows = readArchive(rebuiltEntry.bytes);
      assert.equal(savedRows.length, 1);
      assert.deepEqual(savedRows[0]!.answer, firstPayload);
      // Second cold read restores the exact same 105 with zero executions.
      accept(await secondCold.keep(dupStorage), "restored", 105);
      assert.deepEqual(secondCold.runs, []);
      // Pin stays readable across an edit to `a` until release.
      assert.ok(reader.db.submit("", { update: [sequence("a", "9")] }).success);
      assert.equal(
        reader.db.bind(pin, [])({}, (context) => ({
          success: true,
          value: numberOf(context, "a"),
        })).value,
        1,
      );
    } finally {
      pin.release();
      reader.db.close();
      secondCold.db.close();
    }
  });

  test("preserves refusal storage warnings alongside prior errors when callback edits make the result stale (#8732)", async (): Promise<void> => {
    const seeded = await made();
    const [address, entry] = [...seeded.objects.entries()][0]!;
    const [sumRow] = readArchive(entry.bytes);
    assert.ok(sumRow !== undefined);
    const corruptBytes = writeArchive([
      { ...sumRow, answer: new Uint8Array([255, 255, 255]) },
    ]);
    const storage = createStorage();
    storage.objects.set(address, { ...entry, bytes: corruptBytes, size: corruptBytes.length });

    const session = open(DECLARED);
    const priorError: IAutoMovieCompilerFinding = {
      domain: "compiler",
      producer: "test.prior",
      kind: "range",
      severity: "error",
      path: "$.a",
      segments: ["a"],
      sources: [],
      iterations: [],
      value: 105,
      expected: "Clean run",
      reason: "Prior query failure.",
      fix: "Fix the input.",
    };
    try {
      const result = await keepResult<number, IAutoMovieCompilerFinding, number | null>({
        store: session.db.store,
        entry: "",
        segments: [],
        look: () => session.db.snapshot("") ?? null,
        storage,
        identity: () => ({
          productionDigest: "changes with every edit",
          compilerDigest: "one",
          runtime: "runtime",
          platform: "platform",
          architecture: "architecture",
        }),
        request: {
          key: "sum",
          run: () => {
            const value = session.sum();
            assert.ok(session.db.submit("", { update: [sequence("a", "9")] }).success);
            return { success: false, value, errors: [priorError] };
          },
        },
      });
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.deepEqual(
        result.errors.map(({ kind, severity }) => [kind, severity]),
        [["range", "error"], ["stale", "error"]],
      );
      assert.deepEqual(
        result.warnings?.map(({ kind, severity }) => [kind, severity]),
        [["storage", "warning"]],
      );
      assert.deepEqual(storage.calls, ["read"]);
    } finally {
      session.db.close();
    }
  });
});

test("a context is worth nothing after its request", (): void => {
  const { db }: ReturnType<typeof open> = open(DECLARED);
  let kept: IAutoMovieCompilerQueryContext | undefined;
  read(db, (context) => {
    kept = context;
    assert.equal(db.seen(context).entry, "");
  });
  assert.throws(() => db.seen(kept!), /expired/);
});

test.each(["edit", "conflict", "install"])("archive publication distinguishes a current veto from a generation conflict, %s", async (action) => {
  const session = open(DECLARED);
  try {
    const decisions: boolean[] = [];
    let writes = 0;
    const result = await session.keep({
      read: async () => null,
      async store({ current, expected }) {
        assert.equal(expected, null);
        assert.ok(current);
        decisions.push(current());
        if (action === "edit")
          assert.ok(session.db.submit("", { update: [sequence("a", "7")] }).success);
        decisions.push(current(), current());
        if (!current() || action === "conflict") return false;
        ++writes;
        return true;
      },
    });
    assert.deepEqual(decisions, [true, action !== "edit", action !== "edit"]);
    assert.equal(writes, Number(action === "install"));
    assert.deepEqual(result.success ? [] : result.errors.map(({ kind }) => kind),
      action === "edit" ? ["stale"] : []);
    assert.deepEqual(result.warnings?.map(({ kind }) => kind) ?? [],
      action === "conflict" ? ["storage"] : []);
  } finally {
    session.db.close();
  }
});

test.each([8, 16])("archive conflicts charge the compared prefix of %i bytes including the mismatch", async (size) => {
  const original = await made();
  const [address, entry] = [...original.objects][0]!;
  const [row] = readArchive(entry.bytes);
  assert.ok(row);
  async function conflict(at: number) {
    const trial = AutoMovieCompiler.createJobTrial();
    const scans: number[] = [];
    const session = open(DECLARED, false, () => ({
      ...trial,
      dispatch(action) {
        if (action === "fallbacks") scans.push(trial.usage().spent.traversed);
        trial.dispatch(action);
      },
    }));
    try {
      const storage = createStorage();
      const answer = new Uint8Array(size);
      const other = answer.slice();
      other[at] = 1;
      const bytes = writeArchive([{ ...row, answer }, { ...row, answer: other }]);
      storage.objects.set(address, { ...entry, bytes, size: bytes.length });
      const result = await session.keep(storage);
      assert.ok(result.success);
      assert.equal(result.value.type, "rebuilt");
      assert.equal(result.value.value, 105);
      assert.deepEqual(result.warnings?.map(({ kind }) => kind), ["storage"]);
      assert.equal(scans.length, 1);
      assert.equal(trial.usage().live, 0);
      const replay = open(DECLARED);
      try {
        accept(await replay.keep(storage), "restored", 105);
        assert.deepEqual(replay.runs, []);
      } finally {
        replay.db.close();
      }
      return scans[0]!;
    } finally {
      session.db.close();
    }
  }
  const first = await conflict(0);
  assert.equal(await conflict(1) - first, 2);
  assert.equal(await conflict(size - 1) - first, 2 * (size - 1));
});
