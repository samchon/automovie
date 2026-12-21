import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createDatabase, type IDatabase } from "../database";
import { program } from "../test/program";
import { query } from "../test/query";
import { read } from "../test/read";
import { backdate } from "./backdate";

test("isolate shared result views from the producer and every subsequent reader", (): void => {
  const db: IDatabase = createDatabase();
  const bytes: Uint8Array = new Uint8Array(new SharedArrayBuffer(4));
  bytes[1] = 9;
  const fetch: ReturnType<typeof query<Uint8Array>> = query(db, "shared", () => bytes.subarray(1, 2));
  const output: Uint8Array = read(db, (ctx) => fetch(ctx, "key"));
  bytes[1] = 3;
  assert.equal(output[0], 9);
  output[0] = 1;
  assert.equal(read(db, (ctx) => fetch(ctx, "key"))[0], 9);
  assert.equal(bytes[1], 3);
});

test("an interned argument keeps one backing allocation across entries and consumers", (): void => {
  const db: IDatabase = createDatabase({ capacity: 48000 });
  let calls: number = 0;
  const form: ReturnType<typeof query<Uint8Array>> = query(db, "form", () => new Uint8Array(32768).fill(5));
  const score: ReturnType<typeof db.register<Uint8Array, number, never, "content">> =
    db.register<Uint8Array, number, never, "content">({
      name: "score", keying: "content",
      execute(_ctx, key) {
        ++calls;
        return { success: true, value: key.input[0] };
      },
    });
  const use: ReturnType<typeof query<number | null>> = query(db, "use", (ctx: IAutoMovieCompilerQueryContext, id: string) =>
    score(ctx, { type: "content", input: form(ctx, id) }).value);
  for (const entry of ["first", "second"])
    for (const id of ["left", "right"])
      assert.equal(db.bind(entry, [])({}, (ctx) => ({ success: true, value: use(ctx, id) })).value, 5);
  assert.equal(calls, 1);
  assert.equal(db.store.allocations.size, 1);
  assert.ok(db.store.bytes >= 32768 && db.store.bytes <= db.store.capacity);
  db.close();
  assert.equal(db.store.bytes, 0);
});

test("charge only the adopted owner when two equal views have different backing sizes", (): void => {
  const db: IDatabase = createDatabase();
  const reported: number[] = [];
  const fetch: ReturnType<typeof db.register<number, Uint8Array, never, "content">> =
    db.register<number, Uint8Array, never, "content">({
      name: "shared view", keying: "content",
      execute(_ctx, key) {
        return { success: true, value: new Uint8Array(key.input).subarray(0, 1) };
      },
      allocations(value, retain): void {
        reported.push(value.buffer.byteLength);
        retain(value.buffer, value.buffer.byteLength);
      },
    });
  for (const input of [32768, 65536]) read(db, (ctx) => fetch(ctx, { type: "content", input }));
  assert.deepEqual(reported, [32768, 32768]);
  assert.equal(db.store.allocations.size, 1);
  assert.equal(db.store.interned.size, 1);
  assert.ok(db.memory().retained >= 32768 && db.memory().retained < 65536);
});

test("charge additional owners once and reject inconsistent charges before publishing", (): void => {
  const db: IDatabase = createDatabase({ capacity: 48000 });
  const owner: object = {};
  const fetch: ReturnType<typeof db.register<number, number, never, "content">> =
    db.register<number, number, never, "content">({
      name: "allocation", keying: "content",
      execute: (_ctx, key) => ({ success: true, value: key.input }),
      allocations(value, retain): void { retain(owner, value === 3 ? 1 : 32768); },
    });
  for (const input of [1, 2]) read(db, (ctx) => fetch(ctx, { type: "content", input }));
  assert.equal(db.store.allocations.size, 1);
  assert.equal(db.store.memos.size, 2);
  const retained: number = db.memory().retained;
  assert.ok(retained >= 32768 && retained <= db.store.capacity);
  assert.throws(() => read(db, (ctx) => fetch(ctx, { type: "content", input: 3 })), /Conflicting sizes/);
  assert.equal(db.memory().retained, retained);
  db.close();
  assert.equal(db.memory().retained, 0);
});

test("reclaim oversized keys and values before notifying a cancelling observer", (): void => {
  const db: IDatabase = createDatabase({
    capacity: 4096,
    observe(event): void {
      if (event.type === "evict") throw new Error("cancelled");
    },
  });
  const fetch: ReturnType<typeof db.register<Uint8Array, number, never, "content">> =
    db.register<Uint8Array, number, never, "content">({
      name: "byte", keying: "content",
      execute: (_ctx, key) => ({ success: true, value: key.input[0] }),
    });
  assert.throws(() => read(db, (ctx) => {
    for (const byte of [1, 2]) {
      const input: Uint8Array = new Uint8Array(65536).subarray(0, 1);
      input[0] = byte;
      fetch(ctx, { type: "content", input });
    }
  }), /cancelled/);
  assert.equal(db.store.bytes, 0);
  assert.equal(db.store.memos.size + db.store.allocations.size + db.store.interned.size, 0);
});

test("header verification preserves the retained parent but direct fetch recomputes the value", (): void => {
  const db: IDatabase = createDatabase({ capacity: 8192 });
  const calls: string[] = [];
  const child: ReturnType<typeof query<Uint8Array>> = query(db, "large", (ctx, id) => {
    calls.push("child");
    const data: Uint8Array = new Uint8Array(65536);
    data[0] = ctx.member("program", id)?.field("name")?.value?.length ?? 0;
    return data.subarray(0, 1);
  });
  const parent: ReturnType<typeof query<number>> = query(db, "first", (ctx, id) => {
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
  assert.throws(() => backdate(4, 3), /Backdate/);
});

test("direct fetch of an evicted child header backdates equal output without invalidating its parent", (): void => {
  const db: IDatabase = createDatabase({ capacity: 8192 });
  const calls: string[] = [];
  const child: ReturnType<typeof query<Uint8Array>> = query(db, "large", (ctx, id) => {
    calls.push("child");
    const data: Uint8Array = new Uint8Array(65536);
    data[0] = ctx.member("program", id)?.field("name")?.value?.length ?? 0;
    return data.subarray(0, 1);
  });
  const parent: ReturnType<typeof query<number>> = query(db, "first", (ctx, id) => {
    calls.push("parent");
    return child(ctx, id)[0]!;
  });
  try {
    assert.ok(db.submit("", [program("x", "abc")]).success);
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
    assert.deepEqual(calls.splice(0), ["parent", "child"]);

    // An unrelated edit advances the revision while child's value is evicted.
    assert.ok(db.submit("", { add: [program("unrelated")] }).success);
    assert.equal(read(db, (ctx) => child(ctx, "x"))[0], 3);
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
    assert.deepEqual(calls.splice(0), ["child"]);

    // Changing the input to an equal-output value still backdates through the evicted header.
    assert.ok(db.submit("", { update: [program("x", "def")] }).success);
    assert.equal(read(db, (ctx) => child(ctx, "x"))[0], 3);
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
    assert.deepEqual(calls.splice(0), ["child"]);

    // Changing the output invalidates and recomputes the parent.
    assert.ok(db.submit("", { update: [program("x", "abcd")] }).success);
    assert.equal(read(db, (ctx) => child(ctx, "x"))[0], 4);
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 4);
    assert.deepEqual(calls.splice(0), ["child", "parent", "child"]);
  } finally {
    db.close();
  }
});

test("LRU eviction of a fitting child header still backdates equal output on direct fetch", (): void => {
  const db: IDatabase = createDatabase({ capacity: 28000 });
  const calls: string[] = [];
  const child: ReturnType<typeof query<Uint8Array>> = query(db, "medium", (ctx, id) => {
    calls.push("child");
    const data: Uint8Array = new Uint8Array(12000);
    data[0] = ctx.member("program", id)?.field("name")?.value?.length ?? 0;
    return data;
  });
  const parent: ReturnType<typeof query<number>> = query(db, "first", (ctx, id) => {
    calls.push("parent");
    return child(ctx, id)[0]!;
  });
  const filler: ReturnType<typeof query<Uint8Array>> = query(db, "filler", (_ctx, id) => {
    const data: Uint8Array = new Uint8Array(12000);
    data[0] = id.charCodeAt(0);
    return data;
  });
  try {
    assert.ok(db.submit("", [program("x", "abc")]).success);
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
    // Two filler entries evict child under monotonic LRU while parent stays more recent than both fillers.
    read(db, (ctx) => filler(ctx, "a"));
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
    read(db, (ctx) => filler(ctx, "b"));
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
    calls.length = 0;

    assert.ok(db.submit("", { update: [program("x", "def")] }).success);
    assert.equal(read(db, (ctx) => child(ctx, "x"))[0], 3);
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 3);
    assert.deepEqual(calls.splice(0), ["child"]);

    assert.ok(db.submit("", { update: [program("x", "abcd")] }).success);
    assert.equal(read(db, (ctx) => child(ctx, "x"))[0], 4);
    assert.equal(read(db, (ctx) => parent(ctx, "x")), 4);
    assert.deepEqual(calls.splice(0), ["child", "parent"]);
  } finally {
    db.close();
  }
});

test("zero capacity shares work within each request and releases after every exit", (): void => {
  const db: IDatabase = createDatabase({ capacity: 0 });
  let count: number = 0;
  const next: ReturnType<typeof query<Uint32Array>> = query(db, "allocated", () => new Uint32Array([++count]));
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

test("intern equal values and evict least recently accessed entries within a revision", (): void => {
  const db: IDatabase = createDatabase({ capacity: 30000 });
  const runs: string[] = [];
  const fetch: ReturnType<typeof query<Uint8Array>> = query(db, "bytes", (_ctx, id) => {
    runs.push(id);
    const data: Uint8Array = new Uint8Array(12000);
    data[0] = id.charCodeAt(0);
    return data;
  });
  function call(id: string): void {
    read(db, (ctx) => fetch(ctx, id));
  }
  call("a");
  call("b");
  call("a");
  // "a" was accessed more recently than "b", so inserting "c" evicts "b" under monotonic LRU.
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

test("SIEVE eviction is scan-resistant: a visited hot entry survives a one-shot cold scan", (): void => {
  const db: IDatabase = createDatabase({ capacity: 42000 });
  const runs: string[] = [];
  const fetch: ReturnType<typeof query<Uint8Array>> = query(db, "scan", (_ctx, id) => {
    runs.push(id);
    const data: Uint8Array = new Uint8Array(12000);
    data[0] = id.charCodeAt(0);
    return data;
  });
  const call = (id: string): void => { read(db, (ctx) => fetch(ctx, id)); };
  try {
    // Load hot entry "h" and mark it visited via a hit; also load cold "c1" and "c2".
    call("h");
    call("c1");
    call("h"); // sets h.visited = true
    call("c2");
    runs.length = 0;
    // One-shot cold scan of "s1", "s2" evicts unvisited cold entries before hot "h".
    call("s1");
    call("h"); // hot entry must still be a cache hit!
    call("s2");
    call("h"); // hot entry still survives!
    assert.deepEqual(runs, ["s1", "s2"]);
    assert.ok(db.store.bytes <= db.store.capacity);
  } finally {
    db.close();
  }
});
