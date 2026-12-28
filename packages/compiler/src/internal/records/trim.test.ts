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
import type { IRoot } from "./inputs/IRoot";
import { emptyForest } from "./inputs/emptyForest";
import { ownerForests } from "./ownerForests";
import { releaseRecord } from "./releaseRecord";

test.each([0, 1, 2, 8, 16])("Avoid empty version scans and account for cold store and release allocations for %i units", (count) => {
  const db = createDatabase();
  try {
    const { store } = db;
    assert.equal(store.capacity, 1_073_741_824);
    const ask = db.register<string, string, never>({
      name: "unit", identity: (id) => id,
      execute: (_, { input }) => ({ success: true, value: input }),
    });
    const ids = Array.from({ length: count }, (_, i) => String(i));
    let closing = false;
    let probes = 0;
    const get = store.records.get.bind(store.records);
    Object.defineProperty(store.records, "get", { value(key: string) {
      if (closing) ++probes;
      return get(key);
    } });
    const answers = read(db, (context) => {
      const values = ids.map((input) => ask(context, { input }).value);
      closing = true;
      return values;
    });
    closing = false;
    assert.deepEqual(answers, ids);
    assert.equal(store.beside.size, 0);
    const records = [...store.records.values()];
    assert.equal(records.length, count);
    const detached = new Set<ReadonlyMap<object, number>>();
    for (const record of records) {
      releaseRecord(store, record);
      assert.ok(record.released);
      for (const owners of Object.values(record.owners)) {
        assert.equal(owners.size, 0);
        detached.add(owners);
      }
    }
    assert.deepEqual([store.bytes, store.charges.size, store.records.size], [0, 0, 0]);
    assert.deepEqual([probes, detached.size], [0, count ? 1 : 0]);
  } finally {
    db.close();
  }
});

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

test("a retained report keeps only the digest of an evicted frozen motion", () => {
  const length = 16384;
  const db = createDatabase({ capacity: roomFor(0, length) });
  const calls: string[] = [];
  const compile = db.register<string, { motion: { values: Float64Array }; report: number }, never>({
    name: "compile",
    frozen: true,
    execute(context, { input }) {
      calls.push("compile");
      const values = new Float64Array(length);
      values[0] = nameLength(context, input);
      return { success: true, value: { motion: { values }, report: values[0] } };
    },
  });
  const report = query(db, "report", (context, input) => {
    calls.push("report");
    const answer = compile(context, { input });
    assert.ok(answer.success);
    const child = [...db.store.records.values()].find(({ query }) => query.name === "compile");
    assert.ok(child?.spine?.has(answer.value.motion));
    return answer.value.report;
  });
  try {
    assert.ok(db.submit("", [sequence("x", "abc")]).success);
    assert.equal(read(db, (context) => report(context, "x")), 3);
    const records = [...db.store.records.values()];
    const child = records.find(({ query }) => query.name === "compile");
    const parent = records.find(({ query }) => query.name === "report");
    assert.ok(child && parent?.answer);
    assert.ok(parent.edges.some((edge) => edge.type === "record" && edge.record === child));
    assert.equal(child.readers, 1);
    assert.ok(child.digest);
    assert.equal(child.answer, null);
    assert.equal(child.spine, null);
    assert.ok(db.store.bytes <= db.store.capacity);
    auditStore(db.store);
    assert.equal(read(db, (context) => report(context, "x")), 3);
    assert.deepEqual(calls.splice(0), ["report", "compile"]);
    assert.ok(db.submit("", { update: [sequence("x", "abcd")] }).success);
    assert.equal(read(db, (context) => report(context, "x")), 4);
    assert.deepEqual(calls, ["compile", "report"]);
    assert.equal(child.spine, null);
    auditStore(db.store);
  } finally {
    db.close();
  }
  assert.equal(db.store.bytes, 0);
  assert.equal(db.store.charges.size, 0);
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

test("an answer that goes with the one that asked for it is made anew once", (): void => {
  const length: number = 12000;
  const db: IDatabase = createDatabase({ capacity: roomFor(1, length) });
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
  assert.deepEqual(calls.splice(0), ["reader", "medium"]);
  // One buffer fits. Another one takes the room of what its request did not ask for.
  read(db, (context) => filler(context, "a"));
  assert.equal(db.store.records.size, 1);
  assert.equal(read(db, (context) => reader(context, "x")), 3);
  assert.deepEqual(calls.splice(0), ["reader", "medium"]);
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

test("when the room is full only what the last request asked for stays", (): void => {
  const length: number = 12000;
  const db: IDatabase = createDatabase({ capacity: roomFor(3, length) });
  const runs: string[] = [];
  const fetch: ReturnType<typeof query<Uint8Array>> = query(db, "bytes", (_context, id) => {
    runs.push(id);
    return bufferOf(id.charCodeAt(0), length);
  });
  const call = (...ids: readonly string[]): readonly string[] => {
    read(db, (context) => ids.map((id) => fetch(context, id)[0]!));
    assert.ok(db.store.bytes <= db.store.capacity);
    return runs.splice(0);
  };
  // Three fit, however often each is asked for.
  assert.deepEqual([call("a"), call("b"), call("c", "a"), call("b")], [["a"], ["b"], ["c"], []]);
  assert.deepEqual(call("a", "d"), ["d"]);
  assert.equal(db.store.records.size, 2);
  assert.deepEqual(call("a", "d"), []);
  // One request alone can ask for more. Then the last made go first.
  assert.deepEqual(call("p", "q", "r", "s"), ["p", "q", "r", "s"]);
  assert.deepEqual(call("p", "q", "r"), []);
  db.close();
  assert.equal(db.store.records.size, 0);
});

test("an answer lives as long as the declaration or the answer to which it belongs", (): void => {
  const length: number = 4096;
  const evicted: string[] = [];
  const db: IDatabase = createDatabase({
    observe: ({ type, name }): void => { if (type === "evict") evicted.push(name); },
  });
  const calls: string[] = [];
  const form: ReturnType<typeof query<Uint8Array>> = query(db, "form", (_context, id) => {
    calls.push(`form ${id}`);
    return bufferOf(id.length, length);
  });
  const reader: ReturnType<typeof query<number>> = query(db, "reader", (context, id) => {
    calls.push(`reader ${id}`);
    return form(context, `${"-".repeat(nameLength(context, id))}${id}`)[0]!;
  });
  const ask = (name: string): readonly string[] => {
    assert.ok(db.submit("", { update: [sequence("x", name)] }).success);
    assert.equal(read(db, (context) => reader(context, "x")), name.length + 1);
    auditStore(db.store);
    return calls.splice(0);
  };
  assert.ok(db.submit("", [sequence("x", "a"), sequence("still", "four")]).success);
  assert.equal(read(db, (context) => reader(context, "still")), 9);
  calls.length = 0;

  // The form of the present edition and that of the one before are there, so going back makes only the reader anew.
  assert.deepEqual([ask("bb"), ask("a"), ask("bb"), ask("a")], [
    ["reader x", "form --x"], ["reader x", "form -x"], ["reader x"], ["reader x"],
  ]);
  const held: { bytes: number; records: number; charges: number }[] = [];
  for (let round: number = 0; round < 8; ++round)
    for (const name of ["ccc", "a", "bb", "a"]) {
      ask(name);
      if (name === "bb") held.push({ bytes: db.store.bytes, records: db.store.records.size, charges: db.store.charges.size });
    }
  // Two editions of one declaration, and what belongs to the one that never changed.
  assert.deepEqual(held, held.map(() => held[0]));
  assert.equal(held[0]!.records, 5);
  assert.ok(held[0]!.bytes < 4 * length, `${held[0]!.bytes} bytes`);
  assert.ok(evicted.length > 0 && evicted.every((name) => name === "form"));

  // Nobody has asked for it in all these editions, and still it is right, with the form that it was made from.
  calls.length = 0;
  assert.equal(read(db, (context) => reader(context, "still")), 9);
  assert.equal(read(db, (context) => form(context, "----still"))[0], 9);
  assert.deepEqual(calls, []);

  // Its declaration goes, and with it everything of it once an edition has passed.
  assert.ok(db.submit("", { remove: [{ type: "sequence", id: "still" }] }).success);
  ask("a");
  ask("bb");
  ask("a");
  assert.equal([...db.store.records.values()].filter(({ version }) => version.includes("still")).length, 0);
  db.close();
  assert.deepEqual([db.store.bytes, db.store.records.size, db.store.charges.size], [0, 0, 0]);
});

test("the copy of a declaration goes with its edition, and nothing holds it longer", (): void => {
  const db: IDatabase = createDatabase();
  const reader: ReturnType<typeof query<number>> = query(db, "reader", (context, id) => nameLength(context, id));
  const rootOf = (id: string): IRoot => [...db.snapshot("")!.roots.values()].find(({ node }) => node.id === id)!;
  /** Everything that the session holds: its answers and the present declarations. */
  const held = (): ReadonlySet<unknown> => {
    const seen: Set<unknown> = new Set();
    const stack: unknown[] = [db.store, db.snapshot("")];
    while (stack.length) {
      const one: unknown = stack.pop();
      if (one === null || typeof one !== "object" || seen.has(one)) continue;
      seen.add(one);
      if (one instanceof Map) stack.push(...one.keys(), ...one.values());
      else if (one instanceof Set) stack.push(...one);
      else for (const { value } of Object.values(Object.getOwnPropertyDescriptors(one))) stack.push(value);
    }
    return seen;
  };
  assert.ok(db.submit("", [sequence("x", "a"), sequence("still", "four")]).success);
  const still: IRoot = rootOf("still");
  let before: IRoot = rootOf("x");
  let length: number = 1;
  for (const name of ["bb", "a", "ccc", "a"]) {
    // One reads the declaration of the session, the other an inline one laid over it.
    assert.equal(read(db, (context) => reader(context, "still")), 4);
    assert.equal(db.bind("", [sequence("inline", name)])({}, (context) =>
      ({ success: true, value: reader(context, "x") + reader(context, "inline") })).value, length + name.length);
    assert.ok(held().has(before) && held().has(still));
    assert.ok(db.submit("", { update: [sequence("x", name)] }).success);
    read(db, (context) => reader(context, "x"));
    assert.ok(!held().has(before));
    assert.ok(held().has(still));
    before = rootOf("x");
    length = name.length;
  }
  db.close();
  assert.ok(!held().has(before) && !held().has(still));
});

test("what a pin holds stays right until it is released", (): void => {
  const db: IDatabase = createDatabase();
  const calls: string[] = [];
  const reader: ReturnType<typeof query<number>> = query(db, "reader", (context, id) => {
    calls.push(id);
    return nameLength(context, id);
  });
  assert.ok(db.submit("", [sequence("x", "a")]).success);
  const pin = db.pin("");
  const pinned = (): number | null =>
    db.bind(pin, [])({}, (context) => ({ success: true, value: reader(context, "x") })).value;
  const edit = (name: string): void => {
    assert.ok(db.submit("", { update: [sequence("x", name)] }).success);
    assert.equal(read(db, (context) => reader(context, "x")), name.length);
  };
  edit("bb");
  assert.equal(pinned(), 1);
  calls.length = 0;
  for (const name of ["ccc", "bb", "ccc", "bb"]) edit(name);
  const { size } = db.store.records;
  assert.equal(pinned(), 1);
  assert.equal(calls.length, 4);
  pin.release();
  for (const name of ["ccc", "bb"]) edit(name);
  assert.equal(db.store.records.size, size - 1);
  db.close();
});

test("an edit that is taken back finds every version of a unit that was made for it", (): void => {
  const db: IDatabase = createDatabase();
  const calls: number[] = [];
  const pose = db.register<{ readonly id: string; readonly v: number }, Float64Array, never>({
    name: "pose", identity: (input) => input.id,
    execute(_context, { input: { v } }) {
      calls.push(v);
      return { success: true, value: Float64Array.of(v) };
    },
  });
  // One movement asks for its unit at two times of its work.
  const play = query<number>(db, "play", (context, id) => {
    const length: number = nameLength(context, id);
    return [10 * length, 10 * length + 1].reduce((sum, v) => sum + pose(context, { input: { id, v } }).value![0]!, 0);
  });
  const edit = (name: string): readonly number[] => {
    assert.ok(db.submit("", { update: [sequence("x", name)] }).success);
    assert.equal(read(db, (context) => play(context, "x")), 20 * name.length + 1);
    return calls.splice(0);
  };
  assert.ok(db.submit("", [sequence("x", "a")]).success);
  read(db, (context) => play(context, "x"));
  assert.deepEqual(calls.splice(0), [10, 11]);
  assert.deepEqual(edit("bb"), [20, 21]);
  assert.deepEqual(edit("a"), []);
  assert.deepEqual(edit("bb"), []);
  const { size } = db.store.records;
  for (let turn: number = 0; turn < 20; ++turn) {
    assert.deepEqual(edit("ccc"), [30, 31]);
    assert.deepEqual(edit("dddd"), [40, 41]);
    assert.deepEqual(edit("eeeee"), [50, 51]);
  }
  // Only the edition before the present one stays.
  assert.equal(db.store.records.size, size);
  auditStore(db.store);
  db.close();
});

test("a thousand versions of one identity take the room of two, and the last change is taken back for nothing", (): void => {
  const db: IDatabase = createDatabase();
  const last = db.register<{ readonly id: string; readonly v: number }, Float64Array, never>({
    name: "last", identity: (input) => input.id,
    execute(_context, key) {
      ++calls;
      return { success: true, value: Float64Array.from({ length: 64 }, (_, i) => key.input.v + i) };
    },
  });
  let calls: number = 0;
  const ask = (v: number): void => {
    const { value } = read(db, (context) => last(context, { input: { id: "x", v } }));
    assert.equal(value?.[0], v);
  };
  ask(1);
  ask(2);
  const { bytes } = db.store;
  for (let v: number = 3; v <= 1000; ++v) ask(v);
  assert.equal(db.store.bytes, bytes);
  assert.equal(db.store.records.size, 2);
  for (const v of [999, 1000, 999]) ask(v);
  assert.equal(calls, 1000);
  auditStore(db.store);
  db.close();
});

test("a version that read a declaration is found again too, unless that declaration is another one", (): void => {
  const db: IDatabase = createDatabase();
  const runs: string[] = [];
  const play = db.register<{ readonly id: string; readonly v: number }, Float64Array, never>({
    name: "play", identity: (input) => input.id,
    execute(context, { input: { v } }) {
      runs.push(`play ${v}`);
      return { success: true, value: Float64Array.of(v * nameLength(context, "rig")) };
    },
  });
  const whole = db.register<string, number, never>({
    name: "whole", identity: (input) => input,
    execute(context, { input }) {
      runs.push("whole");
      return { success: true, value: play(context, { input: { id: input, v: nameLength(context, input) } }).value![0]! };
    },
  });
  const ask = (declared: readonly Parameters<typeof sequence>[]): number => {
    assert.ok(db.submit("", { update: declared.map((one) => sequence(...one)) }).success);
    return read(db, (context) => whole(context, { input: "x" }).value!);
  };
  assert.ok(db.submit("", [sequence("x", "a"), sequence("rig", "r")]).success);
  assert.equal(ask([]), 1);
  assert.equal(ask([["x", "bb"]]), 2);
  assert.deepEqual(runs.splice(0), ["whole", "play 1", "whole", "play 2"]);
  assert.equal(ask([["x", "a"]]), 1);
  assert.equal(ask([["x", "bb"]]), 2);
  assert.deepEqual(runs.splice(0), ["whole", "whole"]);
  // The rig that the other version read is another one now.
  assert.equal(ask([["x", "a"], ["rig", "rrr"]]), 3);
  assert.deepEqual(runs.splice(0), ["whole", "play 1"]);
  const { size } = db.store.records;
  for (const name of ["ccc", "dddd", "eeeee"]) assert.equal(ask([["x", name]]), 3 * name.length);
  assert.equal(db.store.records.size, size);
  auditStore(db.store);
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

test("current owners cost no pin visits and all older owners cost one pass", () => {
  for (const size of [8, 16]) {
    let visits = 0;
    const current = emptyForest(new Map(), 1);
    const before = emptyForest(new Map(), 0);
    const entries = new Map([["A", current]]);
    const pins = new Map(Array.from({ length: size }, (_, index) => [{
      get entry() { ++visits; return index % 2 ? "A" : "B"; },
      release() {},
    }, index === 1 ? current : before] as const));
    const owners = ownerForests(entries, pins);
    for (const forest of owners("A")) {
      assert.equal(forest, current);
      break;
    }
    assert.equal(visits, 0);
    for (let i = 0; i < size; ++i) {
      assert.deepEqual([...owners("A")], [current, before]);
      assert.deepEqual([...owners("B")], [before]);
      assert.deepEqual([...owners("missing")], []);
    }
    assert.equal(visits, size);
    pins.clear();
    assert.deepEqual([...ownerForests(entries, pins)("A")], [current]);
  }
});
