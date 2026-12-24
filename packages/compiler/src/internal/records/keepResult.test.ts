import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerStorage,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createStorage } from "../test/createStorage";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";
import { keepResult } from "./keepResult";
import { readArchive } from "./readArchive";

type Kept = Awaited<ReturnType<typeof keepResult<number, IAutoMovieCompilerFinding, null>>>;

function numberOf(context: IAutoMovieCompilerQueryContext, id: string): number {
  return Number(context.member("sequence", id)?.field("name")?.value ?? "0");
}

/**
 * One process in which `sum` reads `a` itself, `b` through `part`, and `c` that it lays over
 * the request. `reader` hands out a function over `a` and `b`, so it cannot be stored, and
 * `bare` is another one that reads `a` itself.
 */
function open(declarations: readonly IAutoMovieDeclaration[], anonymous: boolean = false): {
  readonly db: IDatabase;
  readonly runs: string[];
  readonly sum: () => number;
  readonly keep: (storage: IAutoMovieCompilerStorage, ask?: () => number) => Promise<Kept>;
  readonly readerSum: () => number;
  readonly bareSum: () => number;
} {
  const db: IDatabase = createDatabase();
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

function accept(kept: Kept, type: "restored" | "rebuilt", value: number): void {
  assert.ok(kept.success);
  assert.deepEqual(kept.warnings ?? [], []);
  assert.deepEqual([kept.value.type, kept.value.value], [type, value]);
}

/** A storage into which an earlier process wrote its sum: 1 and 2, and 100 and 2 under the inline declaration. */
async function made(declarations: readonly IAutoMovieDeclaration[] = DECLARED, value: number = 105): Promise<ReturnType<typeof createStorage>> {
  const storage: ReturnType<typeof createStorage> = createStorage();
  accept(await open(declarations).keep(storage), "rebuilt", value);
  return storage;
}

describe("A result that another process kept", (): void => {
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
