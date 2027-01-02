import assert from "node:assert/strict";
import { test } from "vitest";

import { createStorage } from "../test/createStorage";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IDatabase } from "./IDatabase";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { createUsePlan } from "./createUsePlan";
import { drainExhausted } from "./drainExhausted";
import type { IRoot } from "./inputs/IRoot";
import { emptyForest } from "./inputs/emptyForest";
import { keepResult } from "./keepResult";
import { ownerForests } from "./ownerForests";
import { releaseRecord } from "./releaseRecord";
import { versionOf } from "./versionOf";

test.each([8, 16])("releasing %i oversized admissions does not copy the older record table", (count) => {
  const evictions: string[] = [];
  const db = createDatabase({
    capacity: 0,
    observe(event) {
      if (event.type === "evict") evictions.push(event.name);
    },
  });
  const records = db.store.records;
  const values = records.values;
  let enumerations = 0;
  try {
    const queries = Array.from({ length: count }, (_, i) =>
      query(db, "item." + i, () => new Uint8Array(128)));
    records.values = function () {
      ++enumerations;
      return values.call(this);
    };
    const sizes = read(db, (context) => queries.map((ask) => ask(context, "").length));
    assert.deepEqual(sizes, new Array(count).fill(128));
    assert.deepEqual(evictions, queries.map((_, i) => "item." + i).reverse());
    assert.deepEqual([enumerations, records.size, db.store.bytes], [0, 0, 0]);
  } finally {
    records.values = values;
    db.close();
  }
});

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

test.each([8, 16])("the first read behind an edit visits none of %i kept answers until one has expired", (count): void => {
  const evicted: string[] = [];
  const db: IDatabase = createDatabase({
    observe: ({ type, name }): void => { if (type === "evict") evicted.push(name); },
  });
  try {
    const { records } = db.store;
    const values = records.values.bind(records);
    let visited: number = 0;
    Object.defineProperty(records, "values", { *value() {
      for (const record of values()) {
        ++visited;
        yield record;
      }
    } });
    let runs: number = 0;
    const reader = query(db, "reader", (context, id) => {
      ++runs;
      return nameLength(context, id);
    });
    const ids = Array.from({ length: count }, (_, i) => `s${i}`);
    /** The answer, with the answers that were visited and made for it. */
    const ask = (id: string): readonly number[] => {
      visited = runs = 0;
      const value = read(db, (context) => reader(context, id));
      const work = [value, visited, runs];
      auditStore(db.store);
      return work;
    };
    const edit = (id: string, name: string): void => {
      assert.ok(db.submit("", { update: [sequence(id, name)] }).success);
    };
    assert.ok(db.submit("", ids.map((id) => sequence(id, "one"))).success);
    for (const id of ids) assert.equal(ask(id)[0], 3);

    // Both editions of the first one can still be asked for, whether the edit or a pin's release calls for the visit.
    edit("s0", "four");
    assert.deepEqual([ask("s1"), ask("s1"), ask("s0")], [[3, 0, 0], [3, 0, 0], [4, 0, 1]]);
    db.pin("").release();
    assert.deepEqual(ask("s1"), [3, 0, 0]);

    // The others were last asked for two editions ago, so each is tested. All of them are still right.
    edit("s0", "three");
    assert.deepEqual(ask("s1"), [3, count, 0]);
    assert.deepEqual(evicted, []);

    // An expired answer goes even though the last visit found nothing to give up.
    assert.ok(db.submit("", { remove: [{ type: "sequence", id: "s2" }] }).success);
    assert.deepEqual(ask("s1"), [3, count, 0]);
    assert.ok(evicted.length > 0 && evicted.every((name) => name === "reader"));
    assert.ok([...values()].every(({ key }) => key.input !== "s2"));
    assert.deepEqual(ask("s0"), [5, 0, 1]);
  } finally {
    db.close();
  }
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

test.each([0, 64])("undo history follows a particular borrower with %i independent owners", (count) => {
  const db = createDatabase();
  const { store } = db;
  const allocations: string[] = [];
  const allocate = query(db, "allocate", (_context, key) => {
    allocations.push(key);
    return key;
  });
  const use = query(db, "use", (context, key) => allocate(context, key.slice(1)));
  store.queries.get("use")!.historyOwner = (key) => (key as string).slice(0, 1);
  const play = query(db, "play", (context, id) => use(context, id + nameLength(context, id)));
  const other = query(db, "other", nameLength);
  const padding = Array.from({ length: count }, (_, i) => sequence("other" + i, "x"));
  const keys = (name: string) => [...store.records.values()]
    .filter((row) => row.query.name === name).map((row) => row.key.input).sort();
  let clock = 0;
  const advance = () => {
    assert.ok(db.submit("", { update: [sequence("clock", String(++clock))] }).success);
    assert.equal(read(db, (context) => play(context, "b")), "2");
    auditStore(store);
  };
  try {
    assert.ok(db.submit("", [sequence("a", "x"), sequence("b", "x"), sequence("clock"), ...padding]).success);
    read(db, (context) => {
      for (const { id } of padding) assert.equal(other(context, id), 1);
      assert.deepEqual([play(context, "a"), play(context, "b")], ["1", "1"]);
    });
    assert.deepEqual(allocations, ["1"]);
    const pin = db.pin("");
    assert.ok(db.submit("", { update: [sequence("b", "xx")] }).success);
    assert.equal(read(db, (context) => play(context, "b")), "2");
    assert.ok(db.submit("", { remove: [sequence("a")] }).success);
    for (let i = 0; i < 4; ++i) advance();
    assert.deepEqual(keys("use"), ["a1", "b1", "b2"]);
    assert.equal(db.bind(pin, [])({}, (context) => ({ success: true, value: play(context, "a") })).value, "1");
    pin.release();
    for (let i = 0; i < 4; ++i) advance();
    assert.deepEqual(keys("use"), ["b1", "b2"]);
    assert.deepEqual(keys("allocate"), ["1", "2"]);
    const index = store.ownerIndex;
    if (count) {
      assert.ok(index);
      const pending = [...index.pending].filter((row) => row.query.name === "use");
      assert.deepEqual(pending.map((row) => [row.key.input, index.slots.get(row)!.incoming]), [["b1", 0], ["b2", 1]]);
      assert.ok([...index.slots.keys()].some((row) => row.query.name === "play" && !index.pending.has(row)));
    } else assert.equal(index, undefined);
    const bytes = store.bytes;
    for (let i = 0; i < 32; ++i) advance();
    assert.equal(store.bytes, bytes);
    assert.deepEqual(allocations, ["1", "2"]);
    assert.ok(db.submit("", { update: [sequence("b", "x")] }).success);
    assert.equal(read(db, (context) => play(context, "b")), "1");
    assert.deepEqual(allocations, ["1", "2"]);
    assert.ok(db.submit("", { remove: [sequence("b")] }).success);
    for (let i = 0; i < 4; ++i) {
      assert.ok(db.submit("", { update: [sequence("clock", String(++clock))] }).success);
      read(db, () => 0);
    }
    assert.deepEqual(keys("use"), []);
    assert.deepEqual(keys("allocate"), []);
    auditStore(store);
  } finally {
    db.close();
  }
});

test.each([0, 8192])("history never overrides a %i byte capacity under long edits", (capacity) => {
  const db = createDatabase({ capacity });
  try {
    const allocate = query(db, "allocate", (_context, key) => bufferOf(Number(key), 1024));
    const use = query(db, "use", (context, key) => allocate(context, key)[0]!);
    db.store.queries.get("use")!.historyOwner = () => "same";
    const play = query(db, "play", (context, id) => use(context, String(nameLength(context, id))));
    assert.ok(db.submit("", [sequence("x")]).success);
    for (let i = 1; i <= 64; ++i) {
      assert.ok(db.submit("", { update: [sequence("x", "x".repeat(i))] }).success);
      assert.equal(read(db, (context) => play(context, "x")), i);
      assert.ok(db.store.bytes <= capacity);
      auditStore(db.store);
    }
  } finally {
    db.close();
  }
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
  let total: number = 0;
  function hold(owner: object, bytes: number): void {
    const entry = expectedOwners.get(owner);
    if (entry) {
      assert.equal(entry.bytes, bytes);
      ++entry.references;
    } else expectedOwners.set(owner, { bytes, references: 1 });
  }
  for (const rec of seen) {
    const text = rec.version.length + (rec.address?.length ?? 0) + (rec.beside?.length ?? 0);
    const slots = (rec.inputObjects?.size ?? 0) + (rec.beside === null ? 0 : 2);
    const metadata = 2 * text + 8 * slots;
    assert.equal(rec.metadataBytes ?? 0, metadata);
    total += metadata;
    for (const part of [rec.owners.input, rec.owners.edges, rec.owners.answer]) {
      for (const [owner, bytes] of part) hold(owner, bytes);
    }
  }
  // Direct records name roots. Each live root accounts for its own
  // child links once even when several readers hold that root.
  for (const owner of expectedOwners.keys()) {
    const kept = store.kept.get(owner);
    const links = kept?.owners ?? store.opaqueKept.get(owner);
    if (!links) continue;
    for (const [child, bytes] of links) {
      if (child === owner) continue;
      total += 16;
      if (!store.charges.get(owner)?.direct) hold(child, bytes);
    }
    total += kept?.metadataBytes ?? 0;
    if (kept?.encoding) hold(kept.encoding, kept.encoding.byteLength);
  }
  for (const part of store.partDigests.values()) {
    hold(part, 8 * (6 + part.inner.length) + 2 * (part.digest?.length ?? 0));
    if (part.bytes) hold(part.bytes.buffer, part.bytes.buffer.byteLength);
  }
  const index = store.ownerIndex;
  if (index) {
    const members = new Set<number>();
    let readers = 0;
    for (const record of index.slots.keys())
      if (!index.pending.has(record))
        for (const [, , token] of record.scope!.members) {
          members.add(token);
          ++readers;
        }
    hold(index, 8 * (3 + 5 * index.slots.size + 2 * members.size + readers));
  }
  assert.equal(store.charges.size, expectedOwners.size);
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
  // The 48 bytes of input and answer slots exclude the two retained strings.
  const keys = 2 * ("number:256".length + "9:exact.buf|0:|number:256".length);
  const exactDb = createDatabase({ capacity: payload + 48 + keys, shared });
  const tightDb = createDatabase({ capacity: payload + 47 + keys });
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
    assert.equal(exactDb.store.bytes - keys, payload + 48);
    assert.equal(exactDb.store.bytes, exactDb.store.capacity);
    assert.equal(shared.bytes, payload + 40);
    auditStore(exactDb.store);

    // Neither original payload-only limit has space for the retained keys.
    for (const capacity of [payload + 47, payload + 48]) {
      const limited = createDatabase({ capacity });
      try {
        const fetch = makeBuf(limited);
        const result = read(limited, (context) => fetch(context, { input: payload }));
        assert.ok(result.success);
        assert.equal(result.value.byteLength, payload);
        assert.equal(limited.store.bytes, 0);
        assert.equal(limited.store.records.size, 0);
        auditStore(limited.store);
      } finally {
        limited.close();
      }
    }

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
      const versionLength = "content:sha256:".length + 64;
      const identityKeys = 2 * (2 * versionLength + "14:exact.identity|0:|".length);
      assert.equal(idDb.store.bytes - identityKeys, 64);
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

test("Release oversized invariant child keys after eviction", (): void => {
  const payloadBytes: number = 65536;
  const capacity: number = 4096;

  // Walk the reachable object graph from a parent record's `lent` links directly
  // without relying on GC or the store charge ledger.
  const reachableLentPayloadBytes = (lent: Iterable<IRecord>): number => {
    let total: number = 0;
    const seen: Set<object> = new Set();
    const visit = (item: unknown): void => {
      if (item === null || typeof item !== "object" || seen.has(item)) return;
      seen.add(item);
      if (ArrayBuffer.isView(item)) {
        if (!seen.has(item.buffer)) {
          seen.add(item.buffer);
          total += item.byteLength;
        }
        return;
      }
      if (item instanceof ArrayBuffer) {
        total += item.byteLength;
        return;
      }
      if (Array.isArray(item)) {
        for (let i: number = 0; i < item.length; ++i) visit(item[i]);
        return;
      }
      if (item instanceof Map) {
        for (const [k, v] of item) {
          visit(k);
          visit(v);
        }
        return;
      }
      for (const v of Object.values(item as Readonly<Record<string, unknown>>))
        visit(v);
    };
    for (const child of lent) {
      visit(child.key);
      visit(child.answer);
    }
    return total;
  };

  for (const count of [8, 16]) {
    const buildSession = (cap: number) => {
      const db: IDatabase = createDatabase({ capacity: cap });
      let childRuns: number = 0;
      let parentRuns: number = 0;
      const measure = db.register<Uint8Array, number, never>({
        name: "oversized.invariant",
        execute: (_context, { input }) => {
          ++childRuns;
          return { success: true, value: input[0]! + input[input.length - 1]! };
        },
      });
      const small = db.register<number, number, never>({
        name: "small.invariant",
        execute: (_context, { input }) => ({ success: true, value: input * 2 }),
      });
      const parent = db.register<string, number, "note", number>({
        name: "oversized.parent",
        execute: (context, { input }) => {
          ++parentRuns;
          const seed: number = Number(context.member("sequence", "seed")?.field("name")?.value ?? "0");
          const warnTag: string = context.member("sequence", "warn")?.field("name")?.value ?? "";
          let sum: number = small(context, { input: 3 }).value ?? 0;
          for (let i: number = 0; i < count; ++i) {
            const bytes = new Uint8Array(payloadBytes);
            bytes[0] = (seed + i) & 0xff;
            bytes[payloadBytes - 1] = (i * 3 + 1) & 0xff;
            const res = measure(context, { input: bytes });
            sum += res.value ?? 0;
          }
          const warnings = warnTag.length > 0
            ? [{
                domain: "compiler" as const,
                producer: "oversized.parent",
                kind: "note" as const,
                severity: "warning" as const,
                path: "" as const,
                segments: [] as const,
                sources: [] as const,
                iterations: [] as const,
                value: null,
                expected: "clean",
                reason: `warn:${warnTag}:${input}`,
                fix: "none",
              }]
            : undefined;
          if (seed < 0) {
            return {
              success: false,
              value: sum,
              errors: [{
                domain: "compiler" as const,
                producer: "oversized.parent",
                kind: "note" as const,
                severity: "error" as const,
                path: "" as const,
                segments: [] as const,
                sources: [] as const,
                iterations: [] as const,
                value: seed,
                expected: "non-negative",
                reason: "negative seed",
                fix: "use >= 0",
              }],
              ...(warnings ? { warnings } : {}),
            };
          }
          return { success: true, value: sum, ...(warnings ? { warnings } : {}) };
        },
      });
      return {
        db,
        parent,
        small,
        counts: () => ({ childRuns, parentRuns }),
        reset: () => {
          childRuns = 0;
          parentRuns = 0;
        },
      };
    };

    const s = buildSession(capacity);
    const oracle = buildSession(0);
    let pin: ReturnType<IDatabase["pin"]> | undefined;
    try {
      const docs = (seed: number, warn: string) => [
        sequence("seed", String(seed)),
        sequence("warn", warn),
      ];
      assert.ok(s.db.submit("", docs(5, "w1")).success);
      assert.ok(oracle.db.submit("", docs(5, "w1")).success);

      // Compare values and ordered findings against capacity-0 oracle first.
      const first = s.db.bind("", [])<number, "note", number | null>({}, (c) =>
        s.parent(c, { input: "run" }),
      );
      const expectedFirst = oracle.db.bind("", [])<number, "note", number | null>({}, (c) =>
        oracle.parent(c, { input: "run" }),
      );
      assert.deepEqual(first, expectedFirst);
      assert.ok(first.success);
      assert.deepEqual(s.counts(), { childRuns: count, parentRuns: 1 });
      assert.ok(s.db.store.bytes <= capacity);
      auditStore(s.db.store);

      // Surviving parent must reach ZERO released payload bytes and hold ZERO released lent links.
      const parentRec = [...s.db.store.records.values()].find(
        (r) => r.query.name === "oversized.parent",
      )!;
      assert.ok(parentRec !== undefined);
      assert.equal(reachableLentPayloadBytes(parentRec.lent), 0);
      const lentList: readonly IRecord[] = [...parentRec.lent];
      assert.equal(lentList.filter((r) => r.released).length, 0);
      // Only the single non-oversized invariant child (`small.invariant`) remains live in `parentRec.lent`.
      assert.equal(lentList.length, 1);
      assert.equal(lentList[0]!.query.name, "small.invariant");

      // Releasing the surviving child removes both directions of its loan.
      const edgesBefore: number = parentRec.owners.edges.get(parentRec) ?? 0;
      releaseRecord(s.db.store, lentList[0]!);
      const edgesAfter: number = parentRec.owners.edges.get(parentRec) ?? 0;
      assert.equal(edgesBefore - edgesAfter, 3 * 8);
      assert.equal([...parentRec.lent].length, 0);
      auditStore(s.db.store);

      // Warm repeat executes ZERO times.
      s.reset();
      const warm = s.db.bind("", [])<number, "note", number | null>({}, (c) =>
        s.parent(c, { input: "run" }),
      );
      assert.deepEqual(warm, expectedFirst);
      assert.deepEqual(s.counts(), { childRuns: 0, parentRuns: 0 });

      // Pin before warning-only edit + partial failure control.
      pin = s.db.pin("");
      assert.ok(s.db.submit("", docs(5, "w2")).success);
      assert.ok(oracle.db.submit("", docs(5, "w2")).success);
      s.reset();
      const warnChanged = s.db.bind("", [])<number, "note", number | null>({}, (c) =>
        s.parent(c, { input: "run" }),
      );
      const expectedWarn = oracle.db.bind("", [])<number, "note", number | null>({}, (c) =>
        oracle.parent(c, { input: "run" }),
      );
      assert.deepEqual(warnChanged, expectedWarn);
      assert.equal(reachableLentPayloadBytes(parentRec.lent), 0);
      assert.equal([...parentRec.lent].filter((r) => r.released).length, 0);
      assert.ok(s.db.store.bytes <= capacity);
      auditStore(s.db.store);

      // Partial failure control preserves value, ordered errors and warnings, and zero leaked bytes.
      assert.ok(s.db.submit("", docs(-2, "w3")).success);
      assert.ok(oracle.db.submit("", docs(-2, "w3")).success);
      const partial = s.db.bind("", [])<number, "note", number | null>({}, (c) =>
        s.parent(c, { input: "run" }),
      );
      const expectedPartial = oracle.db.bind("", [])<number, "note", number | null>({}, (c) =>
        oracle.parent(c, { input: "run" }),
      );
      assert.ok(!partial.success && partial.value !== null);
      assert.deepEqual(partial, expectedPartial);
      assert.equal(reachableLentPayloadBytes(parentRec.lent), 0);
      assert.ok(s.db.store.bytes <= capacity);
      auditStore(s.db.store);

      // Pinned reader remains readable with original answer across edits and evictions.
      const pinnedRead = s.db.bind(pin, [])<number, "note", number | null>({}, (c) =>
        s.parent(c, { input: "run" }),
      );
      assert.deepEqual(pinnedRead, expectedFirst);
      auditStore(s.db.store);

      // Shared owner control: a kept buffer shared by an evicted child and a surviving record stays alive until its last reader releases it.
      const sharedDb = createDatabase({ capacity: Infinity });
      try {
        const makeBuf = sharedDb.register<number, Uint8Array, never>({
          name: "shared.buf",
          frozen: true,
          execute: () => ({ success: true, value: new Uint8Array(1024).fill(7) }),
        });
        const consumer = sharedDb.register<Uint8Array, number, never>({
          name: "shared.consumer",
          execute: (_c, { input }) => ({ success: true, value: input[0]! }),
        });
        const holder = sharedDb.register<number, Uint8Array, never>({
          name: "shared.holder",
          execute: (c, { input }) => {
            const buf = makeBuf(c, { input }).value!;
            assert.equal(consumer(c, { input: buf }).value, 7);
            return { success: true, value: buf };
          },
        });
        const held = read(sharedDb, (c) => holder(c, { input: 1 }).value!);
        assert.equal(held[0], 7);
        const consumerRec = [...sharedDb.store.records.values()].find(
          (r) => r.query.name === "shared.consumer",
        )!;
        const bufRec = [...sharedDb.store.records.values()].find(
          (r) => r.query.name === "shared.buf",
        )!;
        const root = bufRec.answer!.value as Uint8Array;
        const rawBuf = root.buffer;
        // The producer, forwarding holder and input all name the same
        // view. That one owner keeps the backing store alive.
        assert.equal(sharedDb.store.charges.get(root)?.references, 3);
        assert.equal(sharedDb.store.charges.get(rawBuf)?.references, 1);
        assert.equal(sharedDb.store.charges.get(root)?.children?.get(rawBuf), 1024);
        releaseRecord(sharedDb.store, consumerRec);
        // Evicting `consumerRec` leaves `rawBuf` charged and alive for `bufRec`/`holder`.
        assert.equal(sharedDb.store.charges.get(root)?.references, 2);
        assert.equal(sharedDb.store.charges.get(rawBuf)?.references, 1);
        assert.equal((bufRec.answer!.value as Uint8Array)[0], 7);
        auditStore(sharedDb.store);
      } finally {
        sharedDb.close();
      }
    } finally {
      pin?.release();
      s.db.close();
      oracle.db.close();
    }
    assert.equal(s.db.store.bytes, 0);
    assert.equal(s.db.store.records.size, 0);
    assert.equal(s.db.store.charges.size, 0);
  }
});

test("Release planned intermediates after their final consumer", async (): Promise<void> => {
  const chunkBytes: number = 16384;

  // Measure live answer payload bytes directly across `store.records` (separate from metadata/keying).
  const liveAnswerPayloadBytes = (store: IStore): number => {
    let total: number = 0;
    const seen: Set<object> = new Set();
    for (const record of store.records.values()) {
      const value: unknown = record.answer?.value;
      if (ArrayBuffer.isView(value) && !seen.has(value.buffer)) {
        seen.add(value.buffer);
        total += value.byteLength;
      }
    }
    return total;
  };

  for (const count of [8, 16]) {
    // 1. Single-use chain: compare unplanned (old >= N*B) vs planned (<= B live payload, 1 exec/child, 0 digests, 0 isolation copies).
    const runChain = (
      planned: boolean,
      options?: {
        readonly capacity?: number;
        readonly failAt?: number;
        readonly throwAt?: number;
        readonly retainKey?: number;
        readonly dynamicReaders?: boolean;
        readonly settled?: boolean;
      },
    ) => {
      const db: IDatabase = createDatabase({ capacity: options?.capacity ?? 0 });
      const execs: Map<number, number> = new Map();
      let maxLivePayload: number = 0;
      let digestCount: number = 0;
      const producedBuffers: Set<ArrayBufferLike> = new Set();
      let isolationCopies: number = 0;
      const step = db.register<number, Uint8Array, "range", Uint8Array>({
        name: "plan.step",
        settled: options?.settled ?? false,
        execute: (context, { input }) => {
          execs.set(input, (execs.get(input) ?? 0) + 1);
          const seed: number = Number(context.member("sequence", "seed")?.field("name")?.value ?? "1");
          const buf = new Uint8Array(chunkBytes);
          buf[0] = (seed + input) & 0xff;
          buf[chunkBytes - 1] = (input * 5 + 3) & 0xff;
          producedBuffers.add(buf.buffer);
          if (options?.failAt === input) {
            return {
              success: false,
              value: buf,
              errors: [{
                domain: "compiler",
                producer: "plan.step",
                kind: "range",
                severity: "error",
                path: "",
                segments: [],
                sources: [],
                iterations: [],
                value: input,
                expected: "in-range",
                reason: `partial:${input}`,
                fix: "adjust",
              }],
            };
          }
          return { success: true, value: buf };
        },
      });
      assert.ok(db.submit("", [sequence("seed", "7")]).success);
      const usePlan = planned
        ? createUsePlan({
            entries: [
              { query: "plan.step", uses: 1 },
              ...(options?.retainKey !== undefined
                ? [{ query: "plan.step", input: options.retainKey, hasInput: true, uses: 1, retained: true }]
                : []),
            ],
            ...(options?.dynamicReaders !== undefined && { dynamicReaders: options.dynamicReaders }),
          })
        : undefined;
      const binding = db.bind("", []).withPlan(usePlan);
      let retainedLiveDuringRequest: boolean = false;
      try {
        const result = binding<number, "range", number | null>({}, (context) => {
          let sum: number = 0;
          const errs: {
            readonly domain: "compiler";
            readonly producer: string;
            readonly kind: "range";
            readonly severity: "error";
            readonly path: "";
            readonly segments: readonly [];
            readonly sources: readonly [];
            readonly iterations: readonly [];
            readonly value: number;
            readonly expected: string;
            readonly reason: string;
            readonly fix: string;
          }[] = [];
          for (let i: number = 0; i < count; ++i) {
            if (options?.throwAt === i) throw new Error(`abort-at-${i}`);
            const ans = step(context, { input: i });
            if (ans.value !== null && !producedBuffers.has(ans.value.buffer))
              ++isolationCopies;
            maxLivePayload = Math.max(maxLivePayload, liveAnswerPayloadBytes(db.store));
            if (options?.retainKey !== undefined && i === count - 1) {
              retainedLiveDuringRequest = [...db.store.records.values()].some(
                (r) => r.query.name === "plan.step" && r.version === `number:${options.retainKey}` && r.answer !== null,
              );
            }
            sum += (ans.value?.[0] ?? 0) + (ans.value?.[chunkBytes - 1] ?? 0);
            if (!ans.success)
              errs.push(...(ans.errors as unknown as typeof errs));
          }
          for (const rec of db.store.records.values())
            if (rec.digest !== null) ++digestCount;
          return errs.length > 0
            ? { success: false, value: sum, errors: errs }
            : { success: true, value: sum };
        });
        const peak: number = db.memory().peak;
        const retainedAfter: number = db.store.bytes;
        const recordsAfter: number = db.store.records.size;
        const chargesAfter: number = db.store.charges.size;
        const keptAfter: number = db.store.kept.size;
        return {
          result,
          peak,
          maxLivePayload,
          digestCount,
          isolationCopies,
          retainedLiveDuringRequest,
          execs,
          retainedAfter,
          recordsAfter,
          chargesAfter,
          keptAfter,
        };
      } finally {
        db.close();
      }
    };

    // Baseline unplanned chain keeps >= N * B bytes through the final child.
    const oldChain = runChain(false, { settled: true });
    const plannedChain = runChain(true, { settled: true });
    const detached = runChain(true);
    assert.deepEqual(detached.result, oldChain.result);
    assert.equal(detached.isolationCopies, count);
    assert.ok(detached.maxLivePayload <= chunkBytes);
    assert.ok(detached.peak < 2 * chunkBytes);
    assert.equal(detached.digestCount, 0);
    assert.deepEqual([detached.retainedAfter, detached.recordsAfter, detached.chargesAfter, detached.keptAfter],
      [0, 0, 0, 0]);
    assert.deepEqual(plannedChain.result, oldChain.result);
    assert.ok(oldChain.result.success);
    assert.ok(oldChain.peak >= count * chunkBytes, `expected old peak >= ${count * chunkBytes}, got ${oldChain.peak}`);
    // Planned chain drops each child immediately at last use: live payload <= B, peak <= B + metadata, 0 digests, 0 copies.
    assert.ok(plannedChain.maxLivePayload <= chunkBytes, `maxLivePayload=${plannedChain.maxLivePayload}`);
    assert.ok(plannedChain.peak < 2 * chunkBytes, `planned peak=${plannedChain.peak}`);
    assert.equal(plannedChain.digestCount, 0);
    assert.equal(plannedChain.isolationCopies, 0);
    for (let i: number = 0; i < count; ++i)
      assert.equal(plannedChain.execs.get(i), 1);
    assert.deepEqual(
      [plannedChain.retainedAfter, plannedChain.recordsAfter, plannedChain.chargesAfter, plannedChain.keptAfter],
      [0, 0, 0, 0],
    );

    // Partial refusal preserves exact fallback value and ordered errors, with zero owners left at exit.
    const oldPartial = runChain(false, { failAt: 2 });
    const plannedPartial = runChain(true, { failAt: 2 });
    assert.ok(!plannedPartial.result.success && plannedPartial.result.value !== null);
    assert.deepEqual(plannedPartial.result, oldPartial.result);
    assert.ok(plannedPartial.peak < 2 * chunkBytes);
    assert.deepEqual(
      [plannedPartial.retainedAfter, plannedPartial.recordsAfter, plannedPartial.chargesAfter],
      [0, 0, 0],
    );

    // Retained/aliased override keeps key 0 alive during request while releasing keys 1..N-1.
    const retainedRun = runChain(true, { retainKey: 0 });
    assert.deepEqual(retainedRun.result, oldChain.result);
    assert.equal(retainedRun.retainedLiveDuringRequest, true);
    assert.ok(retainedRun.peak < 3 * chunkBytes);
    assert.equal(retainedRun.retainedAfter, 0);

    // Dynamic readers flag stays conservative (returns undefined plan -> behaves like unplanned).
    const dynamicRun = runChain(true, { dynamicReaders: true });
    assert.deepEqual(dynamicRun.result, oldChain.result);
    assert.ok(dynamicRun.peak >= count * chunkBytes);

    // Early throw cleans up all owners cleanly at zero capacity.
    assert.throws(() => runChain(true, { throwAt: Math.floor(count / 2) }), /abort-at-/);
    {
      const throwDb: IDatabase = createDatabase({ capacity: 0 });
      try {
        const s = throwDb.register<number, Uint8Array, never>({
          name: "throw.step",
          execute: (_c, { input }) => ({ success: true, value: new Uint8Array(chunkBytes).fill(input & 0xff) }),
        });
        const p = createUsePlan({ entries: [{ query: "throw.step", uses: 1 }] });
        assert.throws(() => {
          throwDb.bind("", []).withPlan(p)({}, (ctx) => {
            for (let i: number = 0; i < count; ++i) {
              s(ctx, { input: i });
              if (i === 3) throw new Error("mid-chain-throw");
            }
            return { success: true, value: 0 };
          });
        }, /mid-chain-throw/);
        assert.equal(throwDb.store.bytes, 0);
        assert.equal(throwDb.store.records.size, 0);
        assert.equal(throwDb.store.charges.size, 0);
        assert.equal(throwDb.store.kept.size, 0);
      } finally {
        throwDb.close();
      }
      assert.equal(throwDb.store.bytes, 0);
    }

    // 2. Diamond chain (N diamonds: root -> left(shared(i)) + right(shared(i)) + optional report):
    // Planned peak <= 2B + metadata (vs >= 3*N*B unplanned) and EXACTLY ONE execution per distinct child.
    const runDiamonds = (planned: boolean, withReport: boolean) => {
      const db: IDatabase = createDatabase({ capacity: 0 });
      const sharedExecs: Map<number, number> = new Map();
      const leftExecs: Map<number, number> = new Map();
      const rightExecs: Map<number, number> = new Map();
      let maxLivePayload: number = 0;

      const shared = db.register<number, Uint8Array, never>({
        name: "diamond.shared",
        execute: (_c, { input }) => {
          sharedExecs.set(input, (sharedExecs.get(input) ?? 0) + 1);
          const buf = new Uint8Array(chunkBytes);
          buf[0] = (input + 11) & 0xff;
          return { success: true, value: buf };
        },
      });
      const left = db.register<number, Uint8Array, never>({
        name: "diamond.left",
        execute: (c, { input }) => {
          leftExecs.set(input, (leftExecs.get(input) ?? 0) + 1);
          const base = shared(c, { input }).value!;
          maxLivePayload = Math.max(maxLivePayload, liveAnswerPayloadBytes(db.store));
          const out = new Uint8Array(chunkBytes);
          out[0] = (base[0]! + 1) & 0xff;
          return { success: true, value: out };
        },
      });
      const right = db.register<number, Uint8Array, never>({
        name: "diamond.right",
        execute: (c, { input }) => {
          rightExecs.set(input, (rightExecs.get(input) ?? 0) + 1);
          const base = shared(c, { input }).value!;
          maxLivePayload = Math.max(maxLivePayload, liveAnswerPayloadBytes(db.store));
          const out = new Uint8Array(chunkBytes);
          out[0] = (base[0]! + 2) & 0xff;
          return { success: true, value: out };
        },
      });
      const usePlan = planned
        ? createUsePlan({
            entries: [
              { query: "diamond.shared", uses: 2, extraReaders: withReport ? 1 : 0 },
              { query: "diamond.left", uses: 1 },
              { query: "diamond.right", uses: 1 },
            ],
          })
        : undefined;
      try {
        const res = db.bind("", []).withPlan(usePlan)<number, never, number | null>({}, (ctx) => {
          let total: number = 0;
          for (let i: number = 0; i < count; ++i) {
            const a = left(ctx, { input: i }).value!;
            maxLivePayload = Math.max(maxLivePayload, liveAnswerPayloadBytes(db.store));
            const b = right(ctx, { input: i }).value!;
            maxLivePayload = Math.max(maxLivePayload, liveAnswerPayloadBytes(db.store));
            total += a[0]! + b[0]!;
            if (withReport) {
              const r = shared(ctx, { input: i }).value!;
              total += r[0]!;
            }
          }
          return { success: true, value: total };
        });
        return {
          res,
          peak: db.memory().peak,
          maxLivePayload,
          sharedExecs,
          leftExecs,
          rightExecs,
          after: [db.store.bytes, db.store.records.size, db.store.charges.size] as const,
        };
      } finally {
        db.close();
      }
    };

    const oldDiamond = runDiamonds(false, false);
    const plannedDiamond = runDiamonds(true, false);
    assert.deepEqual(plannedDiamond.res, oldDiamond.res);
    assert.ok(oldDiamond.peak >= 3 * count * chunkBytes, `old diamond peak=${oldDiamond.peak}`);
    assert.ok(plannedDiamond.maxLivePayload <= 2 * chunkBytes, `diamond live=${plannedDiamond.maxLivePayload}`);
    assert.ok(plannedDiamond.peak < 3 * chunkBytes, `diamond peak=${plannedDiamond.peak}`);
    for (let i: number = 0; i < count; ++i) {
      assert.equal(plannedDiamond.sharedExecs.get(i), 1);
      assert.equal(plannedDiamond.leftExecs.get(i), 1);
      assert.equal(plannedDiamond.rightExecs.get(i), 1);
    }
    assert.deepEqual(plannedDiamond.after, [0, 0, 0]);

    // Diamond + report observer (`extraReaders: 1`): shared executes ONCE across left, right, AND report.
    const oldDiamondReport = runDiamonds(false, true);
    const plannedDiamondReport = runDiamonds(true, true);
    assert.deepEqual(plannedDiamondReport.res, oldDiamondReport.res);
    assert.ok(plannedDiamondReport.peak < 3 * chunkBytes);
    for (let i: number = 0; i < count; ++i)
      assert.equal(plannedDiamondReport.sharedExecs.get(i), 1);
    assert.deepEqual(plannedDiamondReport.after, [0, 0, 0]);

    // 3. Archive writer (`keepResult`) stays conservative and restores cleanly on a cold process with zero executions.
    const storage = createStorage();
    const identity = () => ({
      productionDigest: "p",
      compilerDigest: `plan-archive-${count}`,
      runtime: "r",
      platform: "p",
      architecture: "a",
    });
    const makeArchProc = () => {
      const db: IDatabase = createDatabase({ capacity: 0 });
      let runs: number = 0;
      assert.ok(db.submit("", [sequence("seed", "3")]).success);
      const item = db.register<number, Uint8Array, never>({
        name: "arch.item",
        execute: (c, { input }) => {
          ++runs;
          const seed = Number(c.member("sequence", "seed")?.field("name")?.value ?? "0");
          const buf = new Uint8Array(chunkBytes);
          buf[0] = (seed + input) & 0xff;
          return { success: true, value: buf };
        },
      });
      const plan = createUsePlan({ entries: [{ query: "arch.item", uses: 1 }] });
      return {
        db,
        runs: () => runs,
        keep: () =>
          keepResult({
            store: db.store,
            entry: "",
            segments: [],
            look: () => db.snapshot("") ?? null,
            storage,
            identity,
            request: {
              key: "arch-sum",
              run: () =>
                db.bind("", []).withPlan(plan)<number, never, number | null>({}, (ctx) => {
                  let sum: number = 0;
                  for (let i: number = 0; i < 4; ++i) sum += item(ctx, { input: i }).value![0]!;
                  return { success: true, value: sum };
                }),
            },
          }),
      };
    };
    const p1 = makeArchProc();
    const p2 = makeArchProc();
    try {
      const k1 = await p1.keep();
      assert.ok(k1.success && k1.value.type === "rebuilt");
      assert.equal(p1.runs(), 4);
      const k2 = await p2.keep();
      assert.ok(k2.success && k2.value.type === "restored" && k2.value.value === k1.value.value);
      assert.equal(p2.runs(), 0);
    } finally {
      p1.db.close();
      p2.db.close();
    }

    // 4. Tight non-zero capacity (`B - 1` < `B` = 16 KiB: no child payload fits, yet scalar parent + N digest shells fit):
    // equal edit backdates via retained digest (0 parent runs), changed edit recomputes, undo restores.
    const tightCap: number = chunkBytes - 1;
    const editDb: IDatabase = createDatabase({ capacity: tightCap });
    try {
      let childExecs: number = 0;
      let parentExecs: number = 0;
      const chunk = editDb.register<number, Uint8Array, never>({
        name: "edit.chunk",
        execute: (c, { input }) => {
          ++childExecs;
          const raw: string = c.member("sequence", "val")?.field("name")?.value ?? "0";
          const normalized: number = Number(raw); // "5" and "05" produce equal answers!
          const buf = new Uint8Array(chunkBytes);
          buf[0] = (normalized + input) & 0xff;
          return { success: true, value: buf };
        },
      });
      const parent = editDb.register<string, number, never>({
        name: "edit.parent",
        execute: (c) => {
          ++parentExecs;
          let sum: number = 0;
          for (let i: number = 0; i < count; ++i) sum += chunk(c, { input: i }).value![0]!;
          return { success: true, value: sum };
        },
      });
      const plan = createUsePlan({ entries: [{ query: "edit.chunk", uses: 1 }] });
      const ask = () =>
        editDb.bind("", []).withPlan(plan)<number, never, number | null>({}, (c) =>
          parent(c, { input: "top" }),
        );

      assert.ok(editDb.submit("", [sequence("val", "5")]).success);
      const v1 = ask();
      assert.ok(v1.success);
      assert.equal(childExecs, count);
      assert.equal(parentExecs, 1);
      assert.ok(editDb.memory().peak < 2 * chunkBytes, `tight cap peak=${editDb.memory().peak}`);
      assert.ok(editDb.store.bytes <= tightCap);
      auditStore(editDb.store);

      // Equal edit ("5" -> "05"): child recomputes, backdates via retained digest, parent runs 0 times!
      childExecs = 0;
      parentExecs = 0;
      assert.ok(editDb.submit("", [sequence("val", "05")]).success);
      const vEq = ask();
      assert.deepEqual(vEq, v1);
      assert.equal(childExecs, count);
      assert.equal(parentExecs, 0);
      assert.ok(editDb.store.bytes <= tightCap);
      auditStore(editDb.store);

      // Changed edit ("05" -> "9"): both child and parent recompute cleanly.
      childExecs = 0;
      parentExecs = 0;
      assert.ok(editDb.submit("", [sequence("val", "9")]).success);
      const vChanged = ask();
      assert.ok(vChanged.success && vChanged.value !== v1.value);
      assert.equal(childExecs, count);
      assert.equal(parentExecs, 1);
      assert.ok(editDb.store.bytes <= tightCap);
      auditStore(editDb.store);

      // Undo ("9" -> "5"): exact original value restored.
      assert.ok(editDb.submit("", [sequence("val", "5")]).success);
      assert.deepEqual(ask(), v1);
      auditStore(editDb.store);
    } finally {
      editDb.close();
    }
  }

  // 5. Unkeyed `retained: true` dominates earlier and later default entries, and summed use counts enforce safe integers.
  assert.equal(
    createUsePlan({
      entries: [
        { query: "plan.step", uses: 1 },
        { query: "plan.step", uses: 1, retained: true },
      ],
    }),
    undefined,
  );
  assert.equal(
    createUsePlan({
      entries: [
        { query: "plan.step", uses: 1, retained: true },
        { query: "plan.step", uses: 1 },
      ],
    }),
    undefined,
  );
  const mixedDom = createUsePlan({
    entries: [
      { query: "plan.step", uses: 1 },
      { query: "plan.step", uses: 1, retained: true },
      { query: "plan.other", uses: 1 },
    ],
  });
  assert.ok(mixedDom !== undefined);
  assert.equal(mixedDom.queries.get("plan.step")?.defaultUses, "retain");
  assert.equal(mixedDom.queries.get("plan.other")?.defaultUses, 1);

  assert.throws(
    () => createUsePlan({ entries: [{ query: "q", uses: Number.MAX_SAFE_INTEGER, extraReaders: 1 }] }),
    RangeError,
  );
  assert.throws(
    () =>
      createUsePlan({
        entries: [
          { query: "q", uses: Number.MAX_SAFE_INTEGER },
          { query: "q", uses: 1 },
        ],
      }),
    RangeError,
  );
  assert.throws(
    () =>
      createUsePlan({
        entries: [
          { query: "q", input: 7, hasInput: true, uses: Number.MAX_SAFE_INTEGER },
          { query: "q", input: 7, hasInput: true, uses: 1 },
        ],
      }),
    RangeError,
  );
});

test("Planned finite capacity isolates retained records from caller mutation and drains overflow in linear work (#8750)", (): void => {
  const chunkBytes: number = 4096;
  const oneRecordCapacity: number = chunkBytes + 2048;

  const liveAnswerPayloadBytes = (store: IStore): number => {
    let total: number = 0;
    const seen: Set<object> = new Set();
    for (const record of store.records.values()) {
      const value: unknown = record.answer?.value;
      if (ArrayBuffer.isView(value) && !seen.has(value.buffer)) {
        seen.add(value.buffer);
        total += value.byteLength;
      }
    }
    return total;
  };

  const expectedBytes = (label: string): Uint8Array => {
    const fresh: IDatabase = createDatabase({ capacity: Infinity });
    try {
      const step = fresh.register<string, Uint8Array, never>({
        name: "plan.step",
        execute: (_c, { input }) => {
          const out = new Uint8Array(chunkBytes);
          const code: number = input.charCodeAt(0) & 0xff;
          out.fill(code);
          out[0] = (code + 17) & 0xff;
          out[chunkBytes - 1] = (code + 31) & 0xff;
          return { success: true, value: out };
        },
      });
      return read(fresh, (c) => step(c, { input: label }).value!);
    } finally {
      fresh.close();
    }
  };

  const freshA: Uint8Array = expectedBytes("A");
  const freshB: Uint8Array = expectedBytes("B");

  // 1. Positive capacity fitting one record (not two): mutating returned Uint8Array must never corrupt
  //    the record that remained cached after overflow drain, in BOTH orders and for both frozen/unfrozen queries,
  //    with zero rerun widening on the next request.
  for (const frozen of [false, true] as const) {
    for (const order of [["A", "B"], ["B", "A"]] as const) {
      const [firstKey, secondKey] = order;
      const db: IDatabase = createDatabase({ capacity: oneRecordCapacity });
      const execs: Map<string, number> = new Map();
      try {
        const step = db.register<string, Uint8Array, never>({
          name: "plan.step",
          frozen,
          execute: (_c, { input }) => {
            execs.set(input, (execs.get(input) ?? 0) + 1);
            const out = new Uint8Array(chunkBytes);
            const code: number = input.charCodeAt(0) & 0xff;
            out.fill(code);
            out[0] = (code + 17) & 0xff;
            out[chunkBytes - 1] = (code + 31) & 0xff;
            return { success: true, value: out };
          },
        });
        const plan = createUsePlan({ entries: [{ query: "plan.step", uses: 1 }] });
        let firstDroppedBeforeFinish: boolean = false;
        let secondKeptBeforeFinish: boolean = false;
        const firstRun = db.bind("", []).withPlan(plan)<boolean, never, boolean>({}, (ctx) => {
          const first = step(ctx, { input: firstKey }).value!;
          const second = step(ctx, { input: secondKey }).value!;
          const liveVersions = new Set(
            [...db.store.records.values()]
              .filter((r) => r.query.name === "plan.step" && r.answer !== null)
              .map((r) => r.version),
          );
          firstDroppedBeforeFinish = !liveVersions.has(versionOf(firstKey));
          secondKeptBeforeFinish = liveVersions.has(versionOf(secondKey));
          // Mutate both returned buffers in place after reading.
          first.fill(0xee);
          second.fill(0xdd);
          return { success: true, value: true };
        });
        assert.ok(firstRun.success);
        assert.equal(firstDroppedBeforeFinish, true);
        assert.equal(secondKeptBeforeFinish, true);
        assert.equal(execs.get(firstKey), 1);
        assert.equal(execs.get(secondKey), 1);

        // Next request reads the retained key: must reuse (no rerun widening) and match fresh DB exactly!
        const nextSecond = db.bind("", [])<Uint8Array, never, Uint8Array | null>({}, (ctx) =>
          step(ctx, { input: secondKey }),
        );
        assert.ok(nextSecond.success);
        assert.equal(execs.get(secondKey), 1);
        assert.deepEqual(nextSecond.value, secondKey === "B" ? freshB : freshA);
        auditStore(db.store);
      } finally {
        db.close();
      }
    }
  }

  // 2. Same key with B explicitly retained (`retained: true`), BOTH orders:
  //    B stays cached and uncorrupted without re-execution; A is released mid-request on overflow.
  for (const [settled, order] of [
    [true, ["A", "B"]], [true, ["B", "A"]],
    [false, ["A", "B"]], [false, ["B", "A"]],
  ] as const) {
    const db: IDatabase = createDatabase({ capacity: oneRecordCapacity });
    const execs: Map<string, number> = new Map();
    const produced: Map<string, ArrayBufferLike> = new Map();
    try {
      const step = db.register<string, Uint8Array, never>({
        name: "plan.step",
        settled,
        execute: (_c, { input }) => {
          execs.set(input, (execs.get(input) ?? 0) + 1);
          const out = new Uint8Array(chunkBytes);
          const code: number = input.charCodeAt(0) & 0xff;
          out.fill(code);
          out[0] = (code + 17) & 0xff;
          out[chunkBytes - 1] = (code + 31) & 0xff;
          produced.set(input, out.buffer);
          return { success: true, value: out };
        },
      });
      const plan = createUsePlan({
        entries: [
          { query: "plan.step", uses: 1 },
          { query: "plan.step", input: "B", hasInput: true, uses: 1, retained: true },
        ],
      });
      let aDroppedBeforeFinish: boolean = false;
      let bKeptBeforeFinish: boolean = false;
      let aRawHandoff: boolean = false;
      db.bind("", []).withPlan(plan)<boolean, never, boolean>({}, (ctx) => {
        const results: Map<string, Uint8Array> = new Map();
        for (const key of order) {
          const val = step(ctx, { input: key }).value!;
          results.set(key, val);
          if (key === "A" && val.buffer === produced.get("A")) aRawHandoff = true;
        }
        const liveVersions = new Set(
          [...db.store.records.values()]
            .filter((r) => r.query.name === "plan.step" && r.answer !== null)
            .map((r) => r.version),
        );
        aDroppedBeforeFinish = !liveVersions.has(versionOf("A"));
        bKeptBeforeFinish = liveVersions.has(versionOf("B"));
        for (const buf of results.values()) buf.fill(0xcc);
        return { success: true, value: true };
      });
      assert.equal(aDroppedBeforeFinish, true);
      assert.equal(bKeptBeforeFinish, true);
      // A can take the producer's buffer only after a settled, exclusive last use.
      assert.equal(aRawHandoff, settled && order[0] === "B");

      const nextB = db.bind("", [])<Uint8Array, never, Uint8Array | null>({}, (ctx) =>
        step(ctx, { input: "B" }),
      );
      assert.ok(nextB.success);
      assert.equal(execs.get("B"), 1);
      assert.deepEqual(nextB.value, freshB);
      auditStore(db.store);
    } finally {
      db.close();
    }
  }

  // 3. Oversized single-use record is dropped first without evicting fitting cached records.
  for (const settled of [true, false]) {
    const db: IDatabase = createDatabase({ capacity: oneRecordCapacity });
    const execs: Map<string, number> = new Map();
    const produced: Map<string, ArrayBufferLike> = new Map();
    try {
      const step = db.register<string, Uint8Array, never>({
        name: "plan.step",
        settled,
        execute: (_c, { input }) => {
          execs.set(input, (execs.get(input) ?? 0) + 1);
          const size: number = input === "HUGE" ? chunkBytes * 3 : chunkBytes;
          const out = new Uint8Array(size).fill(input === "HUGE" ? 0x99 : 0x41);
          produced.set(input, out.buffer);
          return { success: true, value: out };
        },
      });
      const plan = createUsePlan({ entries: [{ query: "plan.step", uses: 1 }] });
      let hugeHandedOff: boolean = false;
      let aSurvivedBeforeFinish: boolean = false;
      db.bind("", []).withPlan(plan)<boolean, never, boolean>({}, (ctx) => {
        const a = step(ctx, { input: "A" }).value!;
        const huge = step(ctx, { input: "HUGE" }).value!;
        hugeHandedOff = huge.buffer === produced.get("HUGE");
        const liveVersions = new Set(
          [...db.store.records.values()]
            .filter((r) => r.query.name === "plan.step" && r.answer !== null)
            .map((r) => r.version),
        );
        aSurvivedBeforeFinish = liveVersions.has(versionOf("A")) && !liveVersions.has(versionOf("HUGE"));
        a.fill(0xbb);
        huge.fill(0xaa);
        return { success: true, value: true };
      });
      assert.equal(hugeHandedOff, settled);
      assert.equal(aSurvivedBeforeFinish, true);
      const nextA = db.bind("", [])<Uint8Array, never, Uint8Array | null>({}, (ctx) =>
        step(ctx, { input: "A" }),
      );
      assert.ok(nextA.success);
      assert.equal(execs.get("A"), 1);
      assert.equal(nextA.value[0], 0x41);
      auditStore(db.store);
    } finally {
      db.close();
    }
  }

  // 4. Unfrozen plain object (> SMALL_PART) cannot poison `store.verifiedPlain` after zero-capacity release.
  {
    const db: IDatabase = createDatabase({ capacity: 0 });
    try {
      const makeObj = db.register<number, { readonly text: string; readonly items: readonly number[] }, never>({
        name: "plan.obj",
        execute: (_c, { input }) => ({
          success: true,
          value: {
            text: "x".repeat(64),
            items: Array.from({ length: 16 }, (_, i) => input + i),
          },
        }),
      });
      const echo = db.register<unknown, unknown, never>({
        name: "plan.echo",
        execute: (_c, { input }) => ({ success: true, value: input }),
      });
      const plan = createUsePlan({ entries: [{ query: "plan.obj", uses: 1 }] });
      const returned = db.bind("", []).withPlan(plan)<
        { readonly text: string; readonly items: readonly number[] },
        never,
        { readonly text: string; readonly items: readonly number[] } | null
      >({}, (ctx) => makeObj(ctx, { input: 1 }));
      assert.ok(returned.success);
      // Caller mutates returned unfrozen object with a disallowed function property.
      (returned.value as Record<string, unknown>).evil = (): number => 1;
      assert.throws(
        () =>
          db.bind("", [])<unknown, never, unknown>({}, (ctx) =>
            echo(ctx, { input: returned.value }),
          ),
        TypeError,
      );
      auditStore(db.store);
    } finally {
      db.close();
    }
  }

  // Measure exact charged bytes of one `chunkBytes` record so `finiteCapacity` fits
  // `keepCount` records and strictly less than `keepCount + 1` records at every N.
  const singleRecordBytes: number = (() => {
    const probe: IDatabase = createDatabase({ capacity: Infinity });
    try {
      const step = probe.register<number, Uint8Array, never>({
        name: "sweep.step",
        execute: (_c, { input }) => ({ success: true, value: new Uint8Array(chunkBytes).fill(input & 0xff) }),
      });
      read(probe, (c) => step(c, { input: 0 }).value!);
      return probe.store.bytes;
    } finally {
      probe.close();
    }
  })();

  // 5. Finite capacity K = N/2 at N = 16 and 2N = 32: live mid-request identity & byte checks
  //    BEFORE finish discriminate unplanned baseline (N live) from planned (<= K live),
  //    preserve mutation isolation on every returned buffer, and keep the last K records warmly cached.
  for (const count of [16, 32]) {
    const keepCount: number = count / 2;
    const finiteCapacity: number = keepCount * singleRecordBytes + Math.floor(chunkBytes / 2);
    const runSweep = (planned: boolean) => {
      const db: IDatabase = createDatabase({ capacity: finiteCapacity });
      const execs: Map<number, number> = new Map();
      let maxLiveRecordsBeforeFinish: number = 0;
      let maxLivePayloadBeforeFinish: number = 0;
      let evictedPrefixCountBeforeFinish: number = 0;
      const step = db.register<number, Uint8Array, never>({
        name: "sweep.step",
        execute: (_c, { input }) => {
          execs.set(input, (execs.get(input) ?? 0) + 1);
          const out = new Uint8Array(chunkBytes);
          out[0] = (input * 3 + 7) & 0xff;
          out[chunkBytes - 1] = (input * 5 + 11) & 0xff;
          return { success: true, value: out };
        },
      });
      const plan = planned
        ? createUsePlan({ entries: [{ query: "sweep.step", uses: 1 }] })
        : undefined;
      try {
        db.bind("", []).withPlan(plan)<boolean, never, boolean>({}, (ctx) => {
          for (let i: number = 0; i < count; ++i) {
            const buf = step(ctx, { input: i }).value!;
            maxLiveRecordsBeforeFinish = Math.max(maxLiveRecordsBeforeFinish, db.store.records.size);
            maxLivePayloadBeforeFinish = Math.max(
              maxLivePayloadBeforeFinish,
              liveAnswerPayloadBytes(db.store),
            );
            // Mutate every returned buffer immediately after reading.
            buf[0] ^= 0xff;
            buf[chunkBytes - 1] ^= 0xff;
          }
          const liveVersions = new Set(
            [...db.store.records.values()]
              .filter((r) => r.query.name === "sweep.step" && r.answer !== null)
              .map((r) => r.version),
          );
          for (let i: number = 0; i < count - keepCount; ++i)
            if (!liveVersions.has(`number:${i}`)) ++evictedPrefixCountBeforeFinish;
          return { success: true, value: true };
        });
        const retainedReads: { readonly key: number; readonly head: number; readonly tail: number }[] = [];
        db.bind("", [])<boolean, never, boolean>({}, (ctx) => {
          for (let i: number = count - keepCount; i < count; ++i) {
            const buf = step(ctx, { input: i }).value!;
            retainedReads.push({ key: i, head: buf[0]!, tail: buf[chunkBytes - 1]! });
          }
          return { success: true, value: true };
        });
        auditStore(db.store);
        return {
          peak: db.memory().peak,
          maxLiveRecordsBeforeFinish,
          maxLivePayloadBeforeFinish,
          evictedPrefixCountBeforeFinish,
          execs,
          retainedReads,
        };
      } finally {
        db.close();
      }
    };

    const unplanned = runSweep(false);
    const planned = runSweep(true);
    // Unplanned keeps ALL N/2N records live before finish; planned evicts the prefix mid-request!
    assert.equal(unplanned.maxLiveRecordsBeforeFinish, count);
    assert.equal(unplanned.maxLivePayloadBeforeFinish, count * chunkBytes);
    assert.equal(unplanned.evictedPrefixCountBeforeFinish, 0);

    assert.ok(planned.maxLiveRecordsBeforeFinish <= keepCount, `live records=${planned.maxLiveRecordsBeforeFinish}`);
    assert.ok(planned.maxLivePayloadBeforeFinish <= keepCount * chunkBytes, `live payload=${planned.maxLivePayloadBeforeFinish}`);
    assert.equal(planned.evictedPrefixCountBeforeFinish, count - keepCount);
    assert.ok(planned.peak < count * chunkBytes, `planned peak=${planned.peak}`);

    // Tail K records stay cached (0 re-executions) and match fresh values exactly despite Request 1 mutations!
    for (const item of planned.retainedReads) {
      assert.equal(planned.execs.get(item.key), 1);
      assert.equal(item.head, (item.key * 3 + 7) & 0xff);
      assert.equal(item.tail, (item.key * 5 + 11) & 0xff);
    }

    // 6. Direct overflow-drain work proof at N = 16 (K = 8) and 2N = 32 (K = 16):
    //    `drainExhausted` visits only the evicted head record per overflow (exact N - K steps, O(N) linear,
    //    zero `[...exhausted]` snapshot copies vs O(K * (N - K)) = O(N^2) on array copying).
    const drainDb: IDatabase = createDatabase({ capacity: finiteCapacity });
    try {
      const make = drainDb.register<number, Uint8Array, never>({
        name: "drain.step",
        execute: (_c, { input }) => ({ success: true, value: new Uint8Array(chunkBytes).fill(input & 0xff) }),
      });
      let iteratorSteps: number = 0;
      class CountingSet extends Set<IRecord> {
        override *[Symbol.iterator](): SetIterator<IRecord> {
          for (const item of super[Symbol.iterator]()) {
            ++iteratorSteps;
            yield item;
          }
        }
      }
      const exhausted = new CountingSet();
      const base = emptyForest(new Map(), 0);
      const req: IRequest = {
        store: drainDb.store,
        number: 1,
        base,
        bases: new Set([base]),
        running: new Map(),
        aside: new Map(),
        units: new Set(),
        admitted: new Set(),
        loose: new Set(),
        exhausted,
      };
      // Populate N records in the store, enqueueing each into `exhausted` and draining on overflow.
      const recordsByKey: IRecord[] = [];
      drainDb.bind("", [])<boolean, never, boolean>({}, (ctx) => {
        for (let i: number = 0; i < count; ++i) {
          make(ctx, { input: i });
          const rec = [...drainDb.store.records.values()].find(
            (r) => r.query.name === "drain.step" && r.version === versionOf(i),
          )!;
          recordsByKey.push(rec);
          req.admitted.add(rec);
          req.planUses ??= new Map();
          req.planUses.set(rec, 0);
          if (drainDb.store.bytes > drainDb.store.capacity) drainExhausted(req);
          exhausted.add(rec);
        }
        return { success: true, value: true };
      });
      // Exactly 1 head visit per overflow (count - keepCount = 8 at N=16, 16 at N=32), never K * (N - K)!
      assert.equal(iteratorSteps, count - keepCount);
      assert.equal(exhausted.size, keepCount);
      assert.equal(req.admitted.size, keepCount);
      assert.equal(req.planUses?.size, keepCount);
      assert.equal(recordsByKey.slice(0, count - keepCount).every((r) => r.released), true);
      assert.equal(recordsByKey.slice(count - keepCount).every((r) => !r.released && r.answer !== null), true);
      auditStore(drainDb.store);
    } finally {
      drainDb.close();
    }
  }
});
