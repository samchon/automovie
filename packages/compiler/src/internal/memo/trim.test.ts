import assert from "node:assert/strict";
import { test } from "vitest";

import { createDatabase, type IDatabase } from "../database";
import { program } from "../test/program";
import { query } from "../test/query";
import { read } from "../test/read";
import { backdate } from "./backdate";

test("header verification preserves the retained parent but direct fetch recomputes the value", () => {
  const db: IDatabase = createDatabase({ capacity: 8192 });
  const calls: string[] = [];
  const child = query(db, "large", (ctx, id) => {
    calls.push("child");
    const data: Uint8Array = new Uint8Array(65536);
    data[0] = ctx.member("program", id)?.field("name")?.value?.length ?? 0;
    return data.subarray(0, 1);
  });
  const parent = query(db, "first", (ctx, id) => {
    calls.push("parent");
    return child(ctx, id)[0];
  });
  db.submit("", [program("x", "abc")]);
  assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
  assert.ok(db.store.bytes <= db.store.capacity);
  assert.equal(db.store.memos.size, 2);
  assert.equal(db.store.interned.size, 1);
  db.submit("", { add: [program("y")] });
  assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
  assert.deepEqual(calls, ["parent", "child"]);
  const copy: Uint8Array = read(db, (ctx) => child(ctx, "x"));
  copy[0] = 99;
  assert.equal(read(db, (ctx) => child(ctx, "x"))[0], 3);
  assert.deepEqual(calls, ["parent", "child", "child", "child"]);
  for (let i: number = 0; i < 64; ++i) {
    read(db, (ctx) => parent(ctx, String(i)));
    assert.ok(db.store.bytes <= db.store.capacity);
  }
  assert.ok(db.store.memos.size < 64);
  assert.throws(() => backdate(4, 3, 0, 1), /Backdate/);
});

test("zero capacity shares work within each request and releases after every exit", () => {
  const db: IDatabase = createDatabase({ capacity: 0 });
  let count: number = 0;
  const next = query(db, "allocated", () => new Uint32Array([++count]));
  for (const exit of ["return", "refuse", "throw"]) {
    function request(): void {
      db.bind("", [])({}, (ctx) => {
        const first: Uint32Array = next(ctx, "key");
        first[0] = 0;
        assert.equal(next(ctx, "key")[0], count);
        if (exit === "throw") throw new Error("cancelled");
        if (exit === "refuse") return { success: false, value: null, errors: [] };
        return { success: true, value: first };
      });
    }
    if (exit === "throw") assert.throws(request, /cancelled/);
    else request();
    assert.equal(db.store.bytes, 0);
    assert.equal(db.store.interned.size + db.store.memos.size + db.store.allocations.size, 0);
  }
  assert.equal(count, 3);
});

test("intern equal values and break same-revision eviction ties by usage then age", () => {
  const db: IDatabase = createDatabase({ capacity: 30000 });
  const runs: string[] = [];
  const fetch = query(db, "bytes", (_ctx, id) => {
    runs.push(id);
    const data: Uint8Array = new Uint8Array(12000);
    data[0] = id.charCodeAt(0);
    return data;
  });
  function call(id: string): void {
    read(db, (ctx) => fetch(ctx, id));
  }
  call("a");
  call("a");
  call("b");
  call("c");
  call("a");
  call("c");
  assert.deepEqual(runs, ["a", "b", "c"]);
  db.submit("", [program("new revision")]);
  call("b");
  assert.equal(runs.length, 4);
  call("d");
  call("b");
  assert.equal(runs.length, 5);
  call("d2");
  assert.equal(db.store.interned.size, 2);
  assert.ok(db.store.bytes <= db.store.capacity);
  db.close();
  assert.equal(db.store.interned.size, 0);
});
