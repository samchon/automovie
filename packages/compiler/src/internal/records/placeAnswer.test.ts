import type { IAutoMovieCompilerQueryContext, IAutoMovieDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import type { IRead } from "./IRead";
import { createDatabase } from "./createDatabase";

function numberOf(context: IAutoMovieCompilerQueryContext, id: string): number {
  return Number(context.member("sequence", id)?.field("name")?.value ?? "0");
}

/** A session in which `sum` reads `a` itself, `b` through `part`, and `c` that it lays over the request. */
function open(declarations: readonly IAutoMovieDeclaration[]): {
  readonly db: IDatabase;
  readonly sum: (context: IAutoMovieCompilerQueryContext, id: string) => number;
  readonly runs: string[];
} {
  const db: IDatabase = createDatabase();
  const runs: string[] = [];
  assert.ok(db.submit("", declarations).success);
  const part: ReturnType<typeof query<number>> = query(db, "part", (context, id) => {
    runs.push(`part ${id}`);
    return numberOf(context, id);
  });
  const binding: IBinding = db.bind("", []);
  const sum: ReturnType<typeof query<number>> = query(db, "sum", (context) => {
    runs.push("sum");
    const inner = binding({ local: sequence("c", "100") }, (seen) => ({ success: true, value: part(seen, "c") + part(seen, "b") }));
    assert.ok(inner.success);
    return numberOf(context, "a") + part(context, "b") + inner.value;
  });
  return { db, sum, runs };
}

const DECLARED: readonly IAutoMovieDeclaration[] = [sequence("a", "1"), sequence("b", "2"), sequence("other", "9")];

/** The answer 105 and what it read, as another process would hand them over. */
function made(): readonly IRead[] {
  const { db, sum }: ReturnType<typeof open> = open(DECLARED);
  return read(db, (context) => {
    // 1 and 2, and 100 and 2 under the inline declaration.
    assert.equal(sum(context, ""), 105);
    return structuredClone(db.inputsOf(context, "sum", ""));
  });
}

function adopt(session: ReturnType<typeof open>, reads: readonly IRead[], answer: () => number | undefined): boolean {
  return read(session.db, (context) => session.db.adopt(context, {
    name: "sum", input: "", reads,
    answer: () => {
      const value: number | undefined = answer();
      return value === undefined ? undefined : { success: true, value };
    },
  }));
}

describe("An answer that another process made", (): void => {
  test("rests on every place in the declarations once, and on none that a computation laid over them", (): void => {
    const places: readonly unknown[] = made().map(({ id, path, mode, digest }) => [id, path, mode, digest !== undefined]);
    assert.deepEqual([...places].sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1), [
      ["a", ["name"], "value", true], ["a", [], "presence", true],
      ["b", ["name"], "value", true], ["b", [], "presence", true],
    ]);
  });

  test("is taken where everything it read is equal, and nothing runs", (): void => {
    const session: ReturnType<typeof open> = open([sequence("a", "1"), sequence("b", "2"), sequence("other", "changed")]);
    assert.ok(adopt(session, made(), () => 105));
    assert.equal(read(session.db, (context) => session.sum(context, "")), 105);
    assert.ok(session.db.submit("", { update: [sequence("other", "again")] }).success);
    assert.equal(read(session.db, (context) => session.sum(context, "")), 105);
    assert.equal(session.runs.length, 0);
    assert.ok(session.db.submit("", { update: [sequence("b", "3")] }).success);
    assert.equal(read(session.db, (context) => session.sum(context, "")), 107);
    assert.ok(session.runs.includes("sum"));
  });

  test("is not even asked for when something that it read has changed, has gone or has come", (): void => {
    const reads: readonly IRead[] = made();
    for (const declarations of [
      [sequence("a", "1"), sequence("b", "3")], [sequence("a", "1")], [sequence("a"), sequence("b", "2")],
    ]) {
      const session: ReturnType<typeof open> = open(declarations);
      assert.ok(!adopt(session, reads, () => assert.fail("a stale answer was read")));
      assert.equal(session.db.store.records.size, 0);
    }
    const missing: ReturnType<typeof open> = open([sequence("a", "1")]);
    const without: readonly IRead[] = read(missing.db, (context) => {
      assert.equal(missing.sum(context, ""), 101);
      return missing.db.inputsOf(context, "sum", "");
    });
    assert.ok(!adopt(open(DECLARED), without, () => assert.fail("a stale answer was read")));
  });

  test("that cannot be read is computed", (): void => {
    const session: ReturnType<typeof open> = open(DECLARED);
    assert.ok(!adopt(session, made(), () => undefined));
    assert.equal(read(session.db, (context) => session.sum(context, "")), 105);
    assert.ok(session.runs.includes("sum"));
  });

  test("does not take the place of one that this session made and that is right", (): void => {
    const session: ReturnType<typeof open> = open(DECLARED);
    read(session.db, (context) => session.sum(context, ""));
    const runs: number = session.runs.length;
    assert.ok(adopt(session, made(), () => 105));
    // It still knows its parts, so an edit of `a` computes the sum alone.
    assert.ok(session.db.submit("", { update: [sequence("a", "2")] }).success);
    assert.equal(read(session.db, (context) => session.sum(context, "")), 106);
    assert.deepEqual(session.runs.slice(runs), ["sum"]);
  });

  test("is asked for by its name and only within a request that runs", (): void => {
    const { db }: ReturnType<typeof open> = open(DECLARED);
    assert.throws(() => read(db, (context) => db.inputsOf(context, "unknown", "")), /Unknown compiler query/);
    assert.throws(() => read(db, (context) => db.inputsOf(context, "sum", "")), /Nothing was computed/);
    let kept: IAutoMovieCompilerQueryContext | undefined;
    read(db, (context) => {
      kept = context;
      assert.equal(db.seen(context).entry, "");
    });
    assert.throws(() => db.seen(kept!), /expired/);
  });
});
