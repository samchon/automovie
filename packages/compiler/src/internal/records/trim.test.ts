import assert from "node:assert/strict";
import { test } from "vitest";

import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IDatabase } from "./IDatabase";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { releaseRecord } from "./releaseRecord";

/** A buffer whose first element is a number. */
function bufferOf(first: number, length: number): Uint8Array {
  const data: Uint8Array = new Uint8Array(length);
  data[0] = first;
  return data;
}

/** How many bytes a session takes that keeps one answer with a buffer of this length. */
function sizeOf(length: number): number {
  const db: IDatabase = createDatabase();
  const fetch: ReturnType<typeof query<Uint8Array>> = query(db, "one", () => bufferOf(1, length));
  read(db, (context) => fetch(context, "x"));
  const { bytes } = db.store;
  db.close();
  return bytes;
}

/** Room for so many answers of this length and half of another one, which is left for small ones. */
function roomFor(count: number, length: number): number {
  return Math.floor((count + 0.5) * sizeOf(length));
}

function nameLength(context: Parameters<Parameters<typeof query>[2]>[0], id: string): number {
  return context.member("sequence", id)?.field("name")?.value?.length ?? 0;
}

test("an answer is apart from what made it and from everyone who reads it", (): void => {
  const db: IDatabase = createDatabase();
  const bytes: Uint8Array = new Uint8Array(new SharedArrayBuffer(4));
  bytes[1] = 9;
  const fetch: ReturnType<typeof query<Uint8Array>> = query(db, "shared", () => bytes.subarray(1, 2));
  const output: Uint8Array = read(db, (context) => fetch(context, "key"));
  bytes[1] = 3;
  assert.equal(output[0], 9);
  output[0] = 1;
  assert.equal(read(db, (context) => fetch(context, "key"))[0], 9);
  assert.equal(bytes[1], 3);
  // One byte is seen of the four, so one is kept.
  assert.ok(db.memory().retained < 200);
});

test("a kept answer that is an input again holds one buffer, and serves every entry", (): void => {
  const length: number = 32768;
  const db: IDatabase = createDatabase({ capacity: roomFor(1, length) });
  let calls: number = 0;
  const form: ReturnType<typeof query<Uint8Array>> = query(db, "form", () => new Uint8Array(length).fill(5));
  const score: ReturnType<typeof db.register<Uint8Array, number, never>> =
    db.register<Uint8Array, number, never>({
      name: "score",
      execute(_context, key) {
        ++calls;
        return { success: true, value: key.input[0]! };
      },
    });
  const use: ReturnType<typeof query<number | null>> = query(db, "use", (context, id) =>
    score(context, { input: form(context, id) }).value);
  read(db, (context) => use(context, "left"));
  assert.ok(db.store.bytes >= length && db.store.bytes < 2 * length, String(db.store.bytes));
  for (const entry of ["first", "second"])
    for (const id of ["left", "right"])
      assert.equal(db.bind(entry, [])({}, (context) => ({ success: true, value: use(context, id) })).value, 5);
  assert.equal(calls, 1);
  assert.ok(db.store.bytes <= db.store.capacity);
  db.close();
  assert.equal(db.store.bytes, 0);
});

test("everything is dropped before an observer ends the request", (): void => {
  const length: number = 65536;
  const db: IDatabase = createDatabase({
    capacity: roomFor(0, length),
    observe(event): void {
      if (event.type === "evict") throw new Error("cancelled");
    },
  });
  const fetch: ReturnType<typeof db.register<Uint8Array, number, never>> =
    db.register<Uint8Array, number, never>({
      name: "byte", execute: (_context, key) => ({ success: true, value: key.input[0]! }),
    });
  assert.throws(() => read(db, (context) => {
    for (const byte of [1, 2]) fetch(context, { input: bufferOf(byte, length) });
  }), /cancelled/);
  assert.equal(db.store.bytes, 0);
  assert.equal(db.store.records.size + db.store.charges.size, 0);
  assert.equal(read(db, () => 1), 1);
});

test("a dropped answer leaves its readers alone, and is made anew only for who asks for it", (): void => {
  const length: number = 65536;
  const db: IDatabase = createDatabase({ capacity: roomFor(0, length) });
  const calls: string[] = [];
  const large: ReturnType<typeof query<Uint8Array>> = query(db, "large", (context, id) => {
    calls.push("large");
    return bufferOf(nameLength(context, id), length);
  });
  const reader: ReturnType<typeof query<number>> = query(db, "reader", (context, id) => {
    calls.push("reader");
    return large(context, id)[0]!;
  });
  db.submit("", [sequence("x", "abc")]);
  assert.equal(read(db, (context) => reader(context, "x")), 3);
  assert.ok(db.store.bytes <= db.store.capacity);
  assert.equal(db.store.records.size, 2);
  db.submit("", { add: [sequence("y")] });
  assert.equal(read(db, (context) => reader(context, "x")), 3);
  assert.deepEqual(calls, ["reader", "large"]);
  const copy: Uint8Array = read(db, (context) => large(context, "x"));
  copy[0] = 99;
  assert.equal(read(db, (context) => large(context, "x"))[0], 3);
  assert.deepEqual(calls.splice(0), ["reader", "large", "large", "large"]);

  // An equal answer from another input is known by its digest.
  assert.ok(db.submit("", { update: [sequence("x", "def")] }).success);
  assert.equal(read(db, (context) => large(context, "x"))[0], 3);
  assert.equal(read(db, (context) => reader(context, "x")), 3);
  assert.deepEqual(calls.splice(0), ["large"]);
  assert.ok(db.submit("", { update: [sequence("x", "ghi")] }).success);
  assert.equal(read(db, (context) => reader(context, "x")), 3);
  assert.deepEqual(calls.splice(0), ["large"]);

  assert.ok(db.submit("", { update: [sequence("x", "abcd")] }).success);
  assert.equal(read(db, (context) => large(context, "x"))[0], 4);
  assert.equal(read(db, (context) => reader(context, "x")), 4);
  assert.deepEqual(calls.splice(0), ["large", "reader", "large"]);
  // More small answers than the room holds, by the least that one of them takes.
  const least: number = sizeOf(1);
  const many: number = Math.ceil(db.store.capacity / least);
  for (let i: number = 0; i < many; ++i) {
    read(db, (context) => reader(context, String(i)));
    assert.ok(db.store.bytes <= db.store.capacity);
  }
  assert.ok(db.store.records.size < many);
  db.close();
});

test("an answer that fits and was dropped for others is known again by its digest", (): void => {
  const length: number = 12000;
  const db: IDatabase = createDatabase({ capacity: roomFor(2, length) });
  const calls: string[] = [];
  const medium: ReturnType<typeof query<Uint8Array>> = query(db, "medium", (context, id) => {
    calls.push("medium");
    return bufferOf(nameLength(context, id), length);
  });
  const reader: ReturnType<typeof query<number>> = query(db, "reader", (context, id) => {
    calls.push("reader");
    return medium(context, id)[0]!;
  });
  const filler: ReturnType<typeof query<Uint8Array>> = query(db, "filler", (_context, id) => bufferOf(id.charCodeAt(0), length));
  assert.ok(db.submit("", [sequence("x", "abc")]).success);
  assert.equal(read(db, (context) => reader(context, "x")), 3);
  // Two of the three buffers fit, and the reader is asked for after each of them.
  for (const id of ["a", "b"]) {
    read(db, (context) => filler(context, id));
    assert.equal(read(db, (context) => reader(context, "x")), 3);
  }
  calls.length = 0;
  assert.ok(db.submit("", { update: [sequence("x", "def")] }).success);
  assert.equal(read(db, (context) => medium(context, "x"))[0], 3);
  assert.equal(read(db, (context) => reader(context, "x")), 3);
  assert.deepEqual(calls.splice(0), ["medium"]);
  assert.ok(db.submit("", { update: [sequence("x", "abcd")] }).success);
  assert.equal(read(db, (context) => medium(context, "x"))[0], 4);
  assert.equal(read(db, (context) => reader(context, "x")), 4);
  assert.deepEqual(calls.splice(0), ["medium", "reader"]);
  db.close();
});

test("without room an answer serves its own request, however that one ends", (): void => {
  const db: IDatabase = createDatabase({ capacity: 0 });
  let count: number = 0;
  const next: ReturnType<typeof query<Uint32Array>> = query(db, "allocated", () => new Uint32Array([++count]));
  for (const exit of ["return", "refuse", "throw"]) {
    const request = (): void => {
      db.bind("", [])({}, (context) => {
        const first: Uint32Array = next(context, "key");
        first[0] = 0;
        assert.equal(next(context, "key")[0], count);
        if (exit === "throw") throw new Error("cancelled");
        if (exit === "refuse") return { success: false, value: null, errors: [] };
        return { success: true, value: first };
      });
    };
    if (exit === "throw") assert.throws(request, /cancelled/);
    else request();
    assert.equal(db.store.bytes, 0);
    assert.equal(db.store.records.size + db.store.charges.size, 0);
  }
  assert.equal(count, 3);
});

test("without room nothing is left of answers that nobody reads any more", (): void => {
  const db: IDatabase = createDatabase({ capacity: 0 });
  const calls: string[] = [];
  const leaf: ReturnType<typeof query<number>> = query(db, "leaf", (context, id) => {
    calls.push("leaf");
    return nameLength(context, id);
  });
  const reader: ReturnType<typeof query<number>> = query(db, "reader", (context, id) => {
    calls.push("reader");
    return leaf(context, id);
  });
  db.submit("", [sequence("x", "abc")]);
  for (let i: number = 0; i < 2; ++i) assert.equal(read(db, (context) => reader(context, "x")), 3);
  assert.deepEqual(calls, ["reader", "leaf", "reader", "leaf"]);
  assert.equal(db.store.records.size, 0);
  assert.equal(db.store.bytes, 0);
});

test("the answer that was not asked for lately goes first", (): void => {
  const length: number = 12000;
  const db: IDatabase = createDatabase({ capacity: roomFor(2, length) });
  const runs: string[] = [];
  const fetch: ReturnType<typeof query<Uint8Array>> = query(db, "bytes", (_context, id) => {
    runs.push(id);
    return bufferOf(id.charCodeAt(0), length);
  });
  function call(id: string): void {
    read(db, (context) => fetch(context, id));
  }
  for (const id of ["a", "b", "a", "c", "a", "c"]) call(id);
  assert.deepEqual(runs, ["a", "b", "c"]);
  db.submit("", [sequence("another edit")]);
  call("b");
  assert.equal(runs.length, 4);
  call("d");
  call("b");
  assert.equal(runs.length, 5);
  call("e");
  assert.equal(db.store.records.size, 2);
  assert.ok(db.store.bytes <= db.store.capacity);
  db.close();
  assert.equal(db.store.records.size, 0);
});

test("an answer that is asked for again and again outlives a scan over others", (): void => {
  const length: number = 12000;
  const db: IDatabase = createDatabase({ capacity: roomFor(3, length) });
  const runs: string[] = [];
  const fetch: ReturnType<typeof query<Uint8Array>> = query(db, "scan", (_context, id) => {
    runs.push(id);
    return bufferOf(id.charCodeAt(0), length);
  });
  const call = (id: string): void => {
    read(db, (context) => fetch(context, id));
  };
  for (const id of ["hot", "c1", "hot", "c2"]) call(id);
  runs.length = 0;
  for (const id of ["s1", "hot", "s2", "hot"]) call(id);
  assert.deepEqual(runs, ["s1", "s2"]);
  assert.ok(db.store.bytes <= db.store.capacity);
  db.close();
});

test("a thousand versions of one identity take the room of one", (): void => {
  const db: IDatabase = createDatabase();
  const last = db.register<{ readonly id: string; readonly v: number }, Float64Array, never>({
    name: "last", identity: (input) => input.id,
    execute: (_context, key) => ({ success: true, value: Float64Array.from({ length: 64 }, (_, i) => key.input.v + i) }),
  });
  let second: number = 0;
  for (let v: number = 1; v <= 1000; ++v) {
    const { value } = read(db, (context) => last(context, { input: { id: "x", v } }));
    assert.equal(value?.[0], v);
    if (v === 2) second = db.store.bytes;
  }
  assert.equal(db.store.bytes, second);
  assert.equal(db.store.records.size, 1);
  db.close();
});

/** Rebuild owner reference counts and total bytes across every reachable record and verify store invariants. */
function auditStore(store: IStore): void {
  const seen: Set<IRecord> = new Set();
  const stack: IRecord[] = [...store.records.values()];
  for (const group of store.beside.values())
    for (const rec of group) stack.push(rec);
  while (stack.length > 0) {
    const rec = stack.pop()!;
    if (seen.has(rec)) continue;
    seen.add(rec);
    for (const edge of rec.edges)
      if (edge.type === "record") stack.push(edge.record);
  }
  const expectedOwners: Map<object, { bytes: number; references: number }> = new Map();
  for (const rec of seen) {
    for (const part of [rec.owners.input, rec.owners.edges, rec.owners.answer]) {
      for (const [owner, bytes] of part) {
        const entry = expectedOwners.get(owner);
        if (entry) {
          assert.equal(entry.bytes, bytes);
          ++entry.references;
        } else expectedOwners.set(owner, { bytes, references: 1 });
      }
    }
  }
  assert.equal(store.charges.size, expectedOwners.size);
  let total: number = 0;
  for (const [owner, exp] of expectedOwners) {
    const got = store.charges.get(owner);
    assert.ok(got !== undefined);
    assert.equal(got.bytes, exp.bytes);
    assert.equal(got.references, exp.references);
    total += exp.bytes;
  }
  assert.equal(store.bytes, total);
}

test("exact byte accounting for raw ArrayBuffer, frozen identity, complete eviction, and kept-value warning strings (Items 5 & 11)", (): void => {
  const payload: number = 256;
  const shared = createSharedStore({ capacity: 1024 * 1024 });
  // Exact boundary test: N + 48 keeps raw ArrayBuffer(N), N + 47 evicts it.
  const exactDb = createDatabase({ capacity: payload + 48, shared });
  const tightDb = createDatabase({ capacity: payload + 47 });
  const zeroDb = createDatabase({ capacity: 0 });
  try {
    const makeBuf = (target: IDatabase) =>
      target.register<number, ArrayBuffer, never>({
        name: "exact.buf",
        execute: (_context, { input }) => ({ success: true, value: new ArrayBuffer(input) }),
      });
    const fExact = makeBuf(exactDb);
    const fTight = makeBuf(tightDb);
    assert.ok(read(exactDb, (context) => fExact(context, { input: payload })).success);
    assert.equal(exactDb.store.bytes, payload + 48);
    assert.equal(shared.bytes, payload + 40);
    auditStore(exactDb.store);

    assert.ok(read(tightDb, (context) => fTight(context, { input: payload })).success);
    assert.equal(tightDb.store.bytes, 0);
    assert.equal(tightDb.store.records.size, 0);
    assert.equal(tightDb.store.charges.size, 0);
    assert.equal(tightDb.store.beside.size, 0);
    assert.equal(tightDb.store.hand, undefined);
    assert.equal(tightDb.store.oldest, undefined);
    assert.equal(tightDb.store.newest, undefined);
    auditStore(tightDb.store);

    // Session eviction leaves independently owned shared store intact until `shared.close()`.
    for (const rec of [...exactDb.store.records.values()]) releaseRecord(exactDb.store, rec);
    assert.equal(exactDb.store.bytes, 0);
    assert.equal(exactDb.store.charges.size, 0);
    assert.equal(shared.bytes, payload + 40);

    // Frozen identity `[1, 2]` exact local charge = 64 bytes.
    const idDb = createDatabase();
    try {
      const echo = idDb.register<readonly number[], readonly number[], never>({
        name: "exact.identity",
        execute: (_context, { input }) => ({ success: true, value: input }),
      });
      assert.ok(read(idDb, (context) => echo(context, { input: Object.freeze([1, 2]) })).success);
      assert.equal(idDb.store.bytes, 64);
      auditStore(idDb.store);
    } finally {
      idDb.close();
    }

    // Item 11: Parent returning an already-kept child value with a distinct warning string
    // of `k` UTF-16 units grows local bytes by exact `2 * k` and triggers budget eviction.
    const measureWithWarning = (len: number, capacity?: number): { readonly bytes: number; readonly size: number } => {
      const wdb = createDatabase(capacity === undefined ? {} : { capacity });
      try {
        const child = wdb.register<number, { readonly x: number }, never>({
          name: "warn.child",
          execute: (_context, { input }) => ({ success: true, value: { x: input } }),
        });
        const parent = wdb.register<number, { readonly x: number }, "warn">({
          name: "warn.parent",
          execute: (context, { input }) => {
            const got = child(context, { input });
            assert.ok(got.success);
            return {
              success: true,
              value: got.value,
              warnings: [{
                domain: "compiler",
                severity: "warning",
                producer: "warn.parent",
                kind: "warn",
                path: "",
                segments: [],
                sources: [],
                iterations: [],
                value: null,
                expected: "",
                reason: "w".repeat(len),
                fix: "",
              }],
            };
          },
        });
        assert.ok(read(wdb, (context) => parent(context, { input: 1 })).success);
        auditStore(wdb.store);
        return { bytes: wdb.store.bytes, size: wdb.store.records.size };
      } finally {
        wdb.close();
      }
    };
    const k: number = 500;
    const base = measureWithWarning(0);
    const grown = measureWithWarning(k);
    assert.equal(grown.bytes - base.bytes, 2 * k);
    const evicted = measureWithWarning(k, grown.bytes - 1);
    assert.ok(evicted.bytes <= grown.bytes - 1);
  } finally {
    exactDb.close();
    tightDb.close();
    zeroDb.close();
    shared.close();
  }
});
