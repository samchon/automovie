import assert from "node:assert/strict";
import { test } from "vitest";

import { createJobTrial } from "../job/createJobTrial";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { releaseAnswer } from "./releaseAnswer";
import { releaseRecord } from "./releaseRecord";

test("an answer that equals the one before is walked once and never taken into the store", (): void => {
  const db: IDatabase = createDatabase();
  const reads: number[] = [];
  const letters: ReturnType<typeof query<{ readonly count: number }>> = query(db, "letters", (context, id) => {
    const name: string = context.member("sequence", id)!.field("name")!.value!;
    const run: number = reads.push(0) - 1;
    return { get count(): number { ++reads[run]!; return name.length; } };
  });
  db.submit("", [sequence("a", "red")]);
  assert.equal(read(db, (context) => letters(context, "a")).count, 3);
  db.submit("", { update: [sequence("a", "tan")] });
  assert.equal(read(db, (context) => letters(context, "a")).count, 3);
  assert.equal(reads[1], 1);
  db.submit("", { update: [sequence("a", "blue")] });
  assert.equal(read(db, (context) => letters(context, "a")).count, 4);
  assert.deepEqual(reads, [1, 1, 1]);
  db.close();
});

test.each([8, 16])("a retained list of %i slots reads each side once and preserves the consumer on equality", (size) => {
  const trial = createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const reads: number[] = [];
    let consumers = 0;
    const rows = db.register<string, readonly number[], never>({
      name: "measured-rows", settled: true, frozen: true,
      execute: (context) => {
        const name = context.member("sequence", "a")!.field("name")!.value!;
        const index = reads.push(0) - 1;
        const slots = Array.from({ length: size }, (_, i) => i === size - 1 && name === "blue" ? -0 : i);
        return { success: true, value: new Proxy(slots, {
          get(target, key, receiver) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[index]!;
            return Reflect.get(target, key, receiver);
          },
        }) };
      },
    });
    const last = query(db, "last", (context) => {
      ++consumers;
      return rows(context, { input: "" }).value!.at(-1)!;
    });
    function take(name: string): number {
      assert.ok(db.submit("", [sequence("a", name)]).success);
      return read(db, (context) => last(context, ""));
    }
    assert.equal(take("red"), size - 1);
    reads[0] = 0;
    const before = trial.usage().spent.traversed;
    assert.equal(take("tan"), size - 1);
    assert.deepEqual(reads, [size, size]);
    assert.ok(trial.usage().spent.traversed - before >= 16 * size);
    assert.equal(consumers, 1);
    assert.ok(Object.is(take("blue"), -0));
    assert.equal(consumers, 2);
    assert.equal(take("red"), size - 1);
    assert.equal(trial.usage().live, 0);
  } finally {
    db.close();
  }
});

test("partial immutable answer compares each numeric slot once before taking a changed version", () => {
  for (const size of [1024, 2048]) {
    type Value = { readonly edit: number; readonly points: readonly number[] };
    const run = (mode: "same" | "fresh" | "changed" | "unrelated") => {
      const db = createDatabase();
      let reads = 0;
      let comparisons = 0;
      let made = 0;
      let source: number[] = [];
      const call = db.register<number, Value, never>({
        name: "points",
        frozen: true,
        key: (edit) => edit,
        identity: (edit) => mode === "unrelated" ? String(edit) : "line",
        execute: (_context, { input }, before) => {
          ++made;
          if (mode === "same" && before)
            return { success: true, value: { edit: input, points: before.points } };
          source = Array.from({ length: size }, (_, index) => index);
          if (input !== 0 && mode === "changed") source[size - 1] = -0;
          const points = new Proxy(source, {
            get(target, name, receiver) {
              if (typeof name === "string" && /^\d+$/.test(name)) ++reads;
              return Reflect.get(target, name, receiver);
            },
            getOwnPropertyDescriptor(target, name) {
              if (typeof name === "string" && /^\d+$/.test(name)) ++comparisons;
              return Reflect.getOwnPropertyDescriptor(target, name);
            },
          });
          return { success: true, value: { edit: input, points } };
        },
      });
      const at = (input: number): Value => {
        const answer = read(db, (context) => call(context, { input }));
        assert.ok(answer.success);
        return answer.value;
      };
      const first = at(0);
      assert.ok(Object.isFrozen(first.points));
      assert.notEqual(first.points, source);
      assert.equal(reads, size);
      const bytes = size * 8;
      const charged = () => [...db.store.charges].reduce((sum, [owner, cost]) =>
        sum + (Array.isArray(owner) && owner.length === size ? cost.bytes : 0), 0);
      assert.equal(charged(), bytes);
      const initial = db.memory().retained;
      reads = comparisons = 0;
      const other = at(1);
      const { retained, peak } = db.memory();
      const shared = mode === "fresh" || mode === "same";
      assert.equal(other.points === first.points, shared);
      const live = new Set([first.points, other.points]);
      const liveBytes = [...live].reduce((sum, owner) => sum + owner.length * 8, 0);
      const readerOnly = () => [...live].reduce((sum, owner) =>
        sum + (db.store.charges.has(owner) ? 0 : owner.length * 8), 0);
      const copied = charged() - bytes;
      assert.equal(copied, reads * 8);
      assert.equal(liveBytes, charged());
      assert.equal(readerOnly(), 0);
      assert.equal(reads, shared ? 0 : size);
      if (mode === "fresh" || mode === "changed") assert.equal(comparisons, size);
      if (mode === "same" || mode === "unrelated") assert.equal(comparisons, 0);
      assert.equal(other.edit, 1);
      assert.equal(first.edit, 0);
      assert.equal(other.points[size - 1], mode === "changed" ? -0 : size - 1);
      assert.deepEqual(db.store.charges.get(first.points), { bytes: 8 * size, references: shared ? 2 : 1 });
      assert.equal(db.store.charges.has(source), false);
      source[1] = 90;
      assert.equal(other.points[1], 1);
      assert.equal(at(0), first);
      assert.equal(made, 2);
      assert.equal(db.memory().retained, retained);
      assert.ok(peak >= retained && retained > initial);
      assert.equal(charged(), liveBytes);
      const owners = [...db.store.records.values()];
      assert.equal(owners.length, 2);
      releaseRecord(db.store, owners[0]!);
      assert.equal(charged(), bytes);
      assert.equal(readerOnly(), shared ? 0 : bytes);
      releaseRecord(db.store, owners[1]!);
      assert.equal(readerOnly(), liveBytes);
      assert.equal(db.store.charges.size, 0);
      assert.equal(db.memory().retained, 0);
      assert.equal(db.store.partDigests.size, 0);
      db.close();
      assert.equal(charged(), 0);
      assert.equal(readerOnly(), liveBytes);
      assert.equal(first.points[size - 1], size - 1);
      assert.equal(other.points[size - 1], mode === "changed" ? -0 : size - 1);
      return { copied, added: retained - initial, peak, liveBytes };
    };
    const baseline = run("unrelated");
    const fresh = run("fresh");
    const control = run("same");
    const changed = run("changed");
    assert.equal(fresh.copied, 0);
    assert.equal(baseline.copied - fresh.copied, size * 8);
    assert.equal(baseline.liveBytes - fresh.liveBytes, size * 8);
    assert.equal(changed.liveBytes - fresh.liveBytes, size * 8);
    assert.equal(control.added, fresh.added);
    assert.equal(changed.added - fresh.added, size * 8);
    assert.equal(changed.peak - fresh.peak, size * 8);
  }
});

test("partial immutable answer shares a list across simultaneous versions without sharing their records", () => {
  const db = createDatabase();
  const runs: number[] = [];
  type Value = { readonly edit: number; readonly points: readonly number[] };
  const call = db.register<number, Value, never>({
    name: "simultaneous", key: (input) => input, identity: () => "line", frozen: true,
    execute: (_context, { input }) => {
      runs.push(input);
      return { success: true, value: { edit: input, points: new Array<number>(1024).fill(10) } };
    },
  });
  const ask = (...edits: number[]) => read(db, (context) => edits.map((input) => {
    const answer = call(context, { input });
    assert.ok(answer.success);
    return answer.value;
  }));
  const [one, two, again, other] = ask(1, 2, 1, 2);
  assert.ok(one && two);
  assert.equal(one, again);
  assert.equal(two, other);
  assert.notEqual(one, two);
  assert.equal(one.points, two.points);
  assert.deepEqual([one.edit, two.edit], [1, 2]);
  const { store } = db;
  const records = [...store.records.values()].filter(({ query }) => query.name === "simultaneous");
  assert.equal(records.length, 2);
  assert.notEqual(records[0]!.version, records[1]!.version);
  assert.deepEqual(records.map(({ serial, edges }) => [serial, edges.length]), [[1, 0], [1, 0]]);
  assert.deepEqual(store.charges.get(one.points), { bytes: 8192, references: 2 });
  const retained = store.bytes;
  const [second, first] = ask(2, 1);
  assert.equal(first, one);
  assert.equal(second, two);
  assert.deepEqual(runs, [1, 2]);
  assert.equal(store.bytes, retained);
  releaseRecord(store, records[0]!);
  assert.deepEqual(store.charges.get(one.points), { bytes: 8192, references: 1 });
  releaseRecord(store, records[1]!);
  assert.equal(store.bytes, 0);
  assert.equal(store.charges.size, 0);
  assert.equal(store.kept.size, 0);
  assert.equal(store.beside.size, 0);
  db.close();
  assert.equal(one.points[1023], 10);
  assert.equal(two.points[1023], 10);
});

test("partial immutable answer lends storage from a revised version without its serial or its reads", () => {
  const db = createDatabase();
  const runs: string[] = [];
  type Value = { readonly name: string; readonly points: readonly number[] };
  const select = db.register<string, Value, never>({
    name: "choose-row", identity: () => "row", frozen: true,
    execute(context, { input }) {
      runs.push(input);
      const name = context.member("sequence", input)!.field("name")!.value!;
      return { success: true, value: { name, points: new Array<number>(1024).fill(9) } };
    },
  });
  const choose = (input: string) => {
    const got = read(db, (context) => select(context, { input }));
    assert.ok(got.success);
    const record = [...db.store.records.values()].find((one) => one.key.input === input)!;
    assert.deepEqual(record.edges.flatMap((edge) => edge.type === "input" && edge.mode === "value" ? [edge.id] : []), [input]);
    return { row: got.value, serial: record.serial };
  };
  assert.ok(db.submit("", [sequence("a", "first"), sequence("b", "next")]).success);
  const first = choose("a");
  assert.ok(db.submit("", { update: [sequence("a", "next")] }).success);
  const revised = choose("a");
  const other = choose("b");
  assert.deepEqual([first.serial, revised.serial, other.serial], [1, 2, 1]);
  assert.notEqual(revised.row, other.row);
  assert.deepEqual(revised.row, other.row);
  assert.equal(first.row.points, revised.row.points);
  assert.equal(other.row.points, revised.row.points);
  assert.ok(db.submit("", { update: [sequence("a", "third")] }).success);
  assert.equal(choose("b").row, other.row);
  assert.equal(choose("a").serial, 3);
  assert.deepEqual(runs, ["a", "a", "b", "a"]);
  assert.equal(db.store.charges.get(first.row.points)?.references, 2);
  db.close();
  assert.deepEqual([first.row.name, revised.row.name, other.row.name], ["first", "next", "next"]);
});

test("partial immutable answer keeps each root's nested digest until its last input is released", () => {
  const db = createDatabase();
  const { store } = db;
  type Row = { readonly edit: number; readonly points: readonly number[] };
  const produce = db.register<number, Row, never>({
    name: "data", key: (input) => input, identity: () => "unit", frozen: true,
    execute: (_context, { input }) => ({
      success: true, value: { edit: input, points: new Array<number>(1024).fill(8) },
    }),
  });
  const consume = db.register<{ readonly row: Row }, number, never>({
    name: "read-row",
    execute: (_context, { input: { row } }) => ({ success: true, value: row.points[0]! + row.edit }),
  });
  const held = [1, 2].map((edit) => {
    const made = read(db, (context) => produce(context, { input: edit }));
    assert.ok(made.success);
    const row = made.value;
    assert.equal(read(db, (context) => consume(context, { input: { row } })).value, 8 + edit);
    assert.equal(store.partDigests.get(row.points)?.references, edit);
    return row;
  });
  const list = held[0]!.points;
  assert.equal(list, held[1]!.points);
  const records = [...store.records.values()];
  const owners = records.filter(({ query }) => query.name === "data");
  const readers = records.filter(({ query }) => query.name === "read-row");
  assert.deepEqual([owners.length, readers.length], [2, 2]);
  // Four record edges keep two roots. Each root links the list once.
  assert.notEqual(held[0], held[1]);
  for (const row of held) {
    assert.equal(owners.filter((record) => record.owners.answer.has(row)).length, 1);
    assert.equal(readers.filter((record) => record.owners.input.has(row)).length, 1);
    assert.equal(store.charges.get(row)?.references, 2);
    assert.equal(store.charges.get(row)?.children?.get(list), 8192);
  }
  assert.deepEqual(store.charges.get(list), { bytes: 8192, references: 2 });
  for (const owner of owners) releaseRecord(store, owner);
  for (const row of held) assert.equal(store.charges.get(row)?.references, 1);
  assert.equal(store.partDigests.get(list)?.references, 2);
  assert.equal(store.charges.get(list)?.references, 2);
  releaseRecord(store, readers[0]!);
  assert.equal(store.partDigests.get(list)?.references, 1);
  assert.equal(store.charges.get(list)?.references, 1);
  releaseRecord(store, readers[1]!);
  assert.equal(store.partDigests.size, 0);
  assert.equal(store.charges.size, 0);
  assert.equal(store.kept.size, 0);
  assert.equal(store.bytes, 0);
  db.close();
  assert.equal(list[0], 8);
});

test("partial immutable answer preserves aliases through a split, a join and an earlier frozen sibling", () => {
  const db = createDatabase();
  const list = () => Array.from({ length: 1024 }, (_, i) => i);
  type Pair = { readonly edit: number; readonly left: readonly number[]; readonly right: readonly number[] };
  const call = db.register<number, Pair, never>({
    name: "pair", key: (edit) => edit, identity: () => "pair", frozen: true,
    execute: (_context, { input: edit }, previous) => {
      const a = list();
      const b = list();
      const left = edit === 5 ? previous!.right : a;
      const right = edit === 1 ? b : edit === 3 ? previous!.left : a;
      return { success: true, value: { edit, left, right } };
    },
  });
  const readers: Pair[] = [];
  for (const edit of [0, 1, 2, 3, 4, 5, 6]) {
    const answer = read(db, (context) => call(context, { input: edit }));
    assert.ok(answer.success);
    const { left, right } = answer.value;
    assert.equal(left === right, edit % 2 === 0);
    assert.deepEqual(left, right);
    assert.ok(Object.isFrozen(left) && Object.isFrozen(right));
    if (edit === 3) assert.equal(right, readers[2]!.left);
    if (edit === 5) assert.equal(left, readers[4]!.right);
    readers.push(answer.value);
  }
  db.close();
  for (const pair of readers) {
    assert.equal(pair.left === pair.right, pair.edit % 2 === 0);
    assert.deepEqual(pair.left, list());
  }
});

test("partial immutable answer isolates overlapping mutable views and maps beneath a frozen parent", () => {
  const db = createDatabase();
  const bytes = Uint8Array.of(8, 7, 7, 7, 8);
  const v = bytes.subarray(1, 3);
  const w = bytes.subarray(2, 4);
  const names = new Map([["z", 8], ["a", 4]]);
  const make = (edit: number) => Object.freeze({
    edit, points: new Array<number>(1024).fill(8),
    views: Object.freeze([v, edit ? w : v]), names,
  });
  type Value = ReturnType<typeof make>;
  const call = db.register<number, Value, never>({
    name: "views", key: (edit) => edit, identity: () => "views", frozen: true,
    execute: (_context, { input }) => ({ success: true, value: make(input) }),
  });
  const at = (input: number) => {
    const answer = read(db, (context) => call(context, { input }));
    assert.ok(answer.success);
    return answer.value;
  };
  const first = at(0);
  const next = at(1);
  assert.equal(first.points, next.points);
  assert.equal(first.views[0], first.views[1]);
  assert.notEqual(next.views[0], next.views[1]);
  assert.notEqual(next.views[0]!.buffer, next.views[1]!.buffer);
  const allocations = [...db.store.charges].filter(([owner]) => owner instanceof ArrayBuffer);
  assert.deepEqual(allocations.map(([, { bytes, references }]) => [bytes, references]), [[2, 1], [2, 1], [2, 1]]);
  assert.ok(!db.store.charges.has(bytes.buffer));
  for (const view of [...first.views, ...next.views]) {
    assert.equal(view.byteOffset, 0);
    assert.equal(view.byteLength, 2);
    assert.ok(!db.store.charges.has(view.buffer));
  }
  names.clear();
  bytes.fill(0);
  next.views[0]![1] = 100;
  next.names.set("a", 0);
  for (const value of [first, at(1), at(0)]) {
    assert.deepEqual([...value.names], [["a", 4], ["z", 8]]);
    for (const view of value.views) assert.deepEqual([...view], [7, 7]);
  }
  db.close();
  assert.equal(db.memory().retained, 0);
  assert.deepEqual([...first.views[0]!], [7, 7]);
});

test("partial immutable answer separates a warning edit from its two mutable views and immutable payload", () => {
  const db = createDatabase();
  const storage = Uint8Array.of(0, 1, 2, 3, 4, 0);
  type Key = { readonly number: number; readonly first: string };
  type Value = {
    readonly number: number;
    readonly points: readonly number[];
    readonly left: Uint8Array;
    readonly right: Uint8Array;
  };
  const runs: Key[] = [];
  const calculate = db.register<Key, Value, "note">({
    name: "views-with-notes", identity: () => "unit", key: (input) => input, frozen: true,
    execute(_context, { input }) {
      runs.push(input);
      return {
        success: true,
        value: {
          number: input.number, points: new Array<number>(1024).fill(6),
          left: storage.subarray(1, 4), right: storage.subarray(2, 5),
        },
        warnings: [input.first, "last"].map((reason) => ({
          severity: "warning" as const, domain: "compiler" as const, producer: "views-with-notes", kind: "note" as const,
          path: "", segments: [], sources: [], iterations: [], reason, expected: "", value: reason, fix: "",
        })),
      };
    },
  });
  const ask = (number: number, first: string) => {
    const answer = read(db, (context) => calculate(context, { input: { number, first } }));
    assert.ok(answer.success);
    return answer;
  };
  const original = ask(1, "one");
  const intact = (answer: typeof original, number: number, first: string) => {
    assert.equal(answer.value.number, number);
    assert.equal(answer.value.points, original.value.points);
    assert.equal(answer.value.points[1023], 6);
    assert.deepEqual([...answer.value.left], [1, 2, 3]);
    assert.deepEqual([...answer.value.right], [2, 3, 4]);
    assert.deepEqual(answer.warnings!.map(({ reason }) => reason), [first, "last"]);
    for (const view of [answer.value.left, answer.value.right]) {
      assert.equal(view.byteOffset, 0);
      assert.equal(view.buffer.byteLength, 3);
      assert.ok(!db.store.charges.has(view.buffer));
    }
  };
  const holds = (count: number): void => {
    const allocations = [...db.store.charges].filter(([owner]) => owner instanceof ArrayBuffer);
    assert.equal(allocations.length, 2 * count);
    for (const [, charge] of allocations) assert.deepEqual(charge, { bytes: 3, references: 1 });
    assert.equal(db.store.charges.get(original.value.points)?.references ?? 0, count);
    intact(original, 1, "one");
  };
  holds(1);
  const changed = ask(2, "one");
  intact(changed, 2, "one");
  holds(2);
  const warning = ask(2, "two");
  intact(warning, 2, "two");
  holds(2);
  storage.fill(0);
  warning.value.left[1] = 100;
  assert.equal(warning.value.right[0], 2);
  intact(ask(2, "one"), 2, "one");
  holds(2);
  intact(ask(2, "two"), 2, "two");
  holds(2);
  assert.equal(runs.length, 3);
  db.close();
  holds(0);
  intact(changed, 2, "one");
});

test("partial immutable answer keeps caller-owned shared bytes through eviction in both sessions", () => {
  const shared = createSharedStore();
  let executions = 0;
  const session = (capacity: number) => {
    const db = createDatabase({ shared, capacity });
    const call = db.register<number, readonly number[], never>({
      name: "shared.points", key: (input) => input, frozen: true, identity: () => "shared",
      execute: (_context, { input }) => {
        ++executions;
        return { success: true, value: new Array<number>(1024).fill(input) };
      },
    });
    const result = read(db, (context) => call(context, { input: 8 }));
    assert.ok(result.success);
    return { db, value: result.value };
  };
  const first = session(0);
  assert.equal(first.db.memory().retained, 0);
  const bytes = shared.bytes;
  assert.ok(bytes >= 8 * 1024);
  const second = session(Infinity);
  assert.equal(executions, 1);
  assert.equal(first.value, second.value);
  assert.equal(shared.bytes, bytes);
  assert.equal(second.db.store.charges.get(second.value)?.references, 1);
  first.db.close();
  assert.equal(second.value[0], 8);
  second.db.close();
  assert.equal(shared.bytes, bytes);
  shared.close();
  assert.equal(shared.bytes, 0);
  assert.equal(first.value[1023], 8);
  assert.equal(second.value[1023], 8);
});

test("partial immutable answer exports one copy of a view also reached through a map", () => {
  const db = createDatabase();
  const make = (edit: number) => {
    const points = new Array<number>(1024).fill(12);
    const view = Uint8Array.of(1, 2, 3);
    const data = Object.freeze({ points, view });
    const rows = new Map([["first", data], ["second", data]]);
    return Object.freeze(edit === 0 ? { edit, data, rows } : { edit, rows, data });
  };
  const call = db.register<number, ReturnType<typeof make>, never>({
    name: "map", identity: () => "row", key: (input) => input, frozen: true,
    execute: (_context, { input }) => ({ success: true, value: make(input) }),
  });
  const at = (edit: number) => {
    const answer = read(db, (context) => call(context, { input: edit }));
    assert.ok(answer.success);
    const { data, rows } = answer.value;
    assert.equal(rows.get("first"), data);
    assert.equal(rows.get("second"), data);
    assert.equal(rows.get("first")!.view, data.view);
    assert.ok(Object.isFrozen(data.points));
    return answer.value;
  };
  const old = at(0);
  const other = at(1);
  assert.equal(old.data.points, other.data.points);
  assert.notEqual(old.data.view, other.data.view);
  other.rows.get("first")!.view[0] = 42;
  assert.equal(other.data.view[0], 42);
  other.rows.clear();
  assert.deepEqual([...at(1).data.view], [1, 2, 3]);
  db.close();
  assert.deepEqual([...old.data.view], [1, 2, 3]);
});

test("partial immutable answer keeps a distinct copy when a new map entry also names the old list", () => {
  type Data = {
    readonly points: readonly number[];
    readonly more?: ReadonlyMap<string, readonly number[]>;
  };
  for (const mapFirst of [false, true]) {
    const db = createDatabase();
    const call = db.register<number, Data, never>({
      name: "nested", key: (input) => input, identity: () => "line", frozen: true,
      execute(_context, _key, before) {
        const points = new Array<number>(1024).fill(3);
        if (!before) return { success: true, value: { points } };
        const more = new Map([["prior", before.points], ["current", points]]);
        return { success: true, value: mapFirst ? { more, points } : { points, more } };
      },
    });
    const old = read(db, (context) => call(context, { input: 0 }));
    const next = read(db, (context) => call(context, { input: 1 }));
    assert.ok(old.success && next.success);
    assert.equal(next.value.more!.get("prior"), old.value.points);
    assert.equal(next.value.more!.get("current"), next.value.points);
    assert.notEqual(next.value.points, old.value.points);
    assert.deepEqual(next.value.points, old.value.points);
    assert.equal(db.store.charges.get(old.value.points)?.references, 2);
    assert.equal(db.store.charges.get(next.value.points)?.references, 1);
    db.close();
    assert.equal(next.value.more!.get("prior")![0], 3);
  }
});

test("partial immutable answer follows an equal source switch, warnings, failure and undo", () => {
  const db = createDatabase();
  const runs: string[] = [];
  const size = 1024;
  const pure = db.register<number, number, never>({
    name: "scale", key: (value) => value,
    execute: (_context, { input }) => {
      runs.push("scale");
      return { success: true, value: input * 2 };
    },
  });
  type Value = { readonly result: number; readonly points: readonly number[] };
  const select = db.register<string, Value, "note">({
    name: "select", frozen: true,
    execute: (context) => {
      runs.push("select");
      const name = (id: string): string => context.member("sequence", id)!.field("name")!.value!;
      const source = name("choice");
      const value = name(source);
      const warning = name(source + "Note");
      if (value === "throw") throw new Error("missing result");
      const scaled = pure(context, { input: Number(value) });
      assert.ok(scaled.success);
      const points = Array.from({ length: size }, (_, i) => i);
      return {
        success: true, value: { result: scaled.value, points },
        warnings: [warning, "last"].map((reason) => ({
          domain: "compiler" as const, severity: "warning" as const, producer: "select", kind: "note" as const,
          path: "", segments: [], sources: [], iterations: [], value: reason, expected: "", reason, fix: "",
        })),
      };
    },
  });
  const display = query(db, "display", (context) => {
    runs.push("display");
    const answer = select(context, { input: "" });
    assert.ok(answer.success);
    return [String(answer.value.result), ...answer.warnings!.map(({ reason }) => reason)];
  });
  assert.ok(db.submit("", [
    sequence("choice", "A"), sequence("A", "3"), sequence("B", "3"),
    sequence("ANote", "first"), sequence("BNote", "first"),
  ]).success);
  const pin = db.pin("");
  const show = () => read(db, (context) => display(context, ""));
  const get = () => read(db, (context) => select(context, { input: "" }));
  assert.deepEqual(show(), ["6", "first", "last"]);
  const first = get();
  assert.ok(first.success);
  assert.deepEqual(runs.splice(0), ["display", "select", "scale"]);
  const change = (id: string, name: string): void => {
    assert.ok(db.submit("", { update: [sequence(id, name)] }).success);
  };
  const check = (value: string, note: string, expected: readonly string[]): void => {
    assert.deepEqual(show(), [value, note, "last"]);
    const current = get();
    assert.ok(current.success);
    assert.equal(current.value.points, first.value.points);
    assert.deepEqual(runs.splice(0), expected);
    assert.equal(first.value.result, 6);
    assert.deepEqual(first.warnings!.map(({ reason }) => reason), ["first", "last"]);
    assert.equal(first.value.points[size - 1], size - 1);
  };
  change("choice", "B");
  check("6", "first", ["select"]);
  assert.equal(get(), first);
  change("A", "4");
  check("6", "first", []);
  change("B", "4");
  check("8", "first", ["select", "scale", "display"]);
  change("BNote", "second");
  check("8", "second", ["select", "display"]);
  change("B", "throw");
  const retained = db.memory().retained;
  assert.throws(show, /missing result/);
  assert.deepEqual(runs.splice(0), ["select"]);
  assert.equal(db.memory().retained, retained);
  assert.deepEqual(first.warnings!.map(({ reason }) => reason), ["first", "last"]);
  change("B", "4");
  check("8", "second", []);
  change("BNote", "first");
  check("8", "first", ["select", "display"]);
  change("choice", "A");
  check("8", "first", ["select"]);
  change("B", "5");
  change("BNote", "unused");
  check("8", "first", []);
  change("ANote", "active");
  check("8", "active", ["select", "display"]);
  change("A", "6");
  check("12", "active", ["select", "scale", "display"]);
  const pinned = db.bind(pin, [])<readonly string[], never>({}, (context) => ({
    success: true, value: display(context, ""),
  }));
  assert.deepEqual(pinned.value, ["6", "first", "last"]);
  assert.deepEqual(show(), ["12", "active", "last"]);
  pin.release();
  db.close();
  assert.equal(first.value.result, 6);
  assert.equal(first.value.points[size - 1], size - 1);
  assert.deepEqual(first.warnings!.map(({ reason }) => reason), ["first", "last"]);
});

test("partial immutable answer rejects uncertain slots and does not publish a failed ownership walk", () => {
  const db = createDatabase();
  const made: number[][] = [];
  const call = db.register<number, { readonly edit: number; readonly points: readonly (number | undefined)[] }, never>({
    name: "slots", identity: () => "line", key: (input) => input, frozen: true,
    execute: (_context, { input }) => {
      const points = new Array<number>(1024).fill(0);
      made.push(points);
      if (input === 1) Object.defineProperty(points, 7, { get: () => 0, enumerable: true });
      if (input === 2) delete points[7];
      if (input === 3) Object.defineProperty(points, 7, { value: undefined, enumerable: true });
      if (input === 4) points[7] = -0;
      const extra = input === 5 ? { invalid: Symbol("unowned") } : {};
      return { success: true, value: { edit: input, points, ...extra } };
    },
  });
  const at = (input: number) => {
    const result = read(db, (context) => call(context, { input }));
    assert.ok(result.success);
    return result.value.points;
  };
  const first = at(0);
  const accessor = at(1);
  assert.notEqual(accessor, first);
  assert.deepEqual(accessor, first);
  assert.equal(Object.hasOwn(at(2), 7), false);
  const explicit = at(3);
  assert.ok(Object.hasOwn(explicit, 7));
  assert.equal(explicit[7], undefined);
  const negative = at(4);
  assert.equal(negative[7], -0);
  assert.equal(first[7], 0);
  const previous = at(0);
  assert.throws(() => at(5), /function or symbol/);
  assert.equal(db.store.charges.get(previous)?.references, 1);
  assert.equal(at(0), previous);
  for (const source of made) assert.equal(db.store.charges.has(source), false);
  db.close();
  assert.equal(previous[7], 0);
  assert.equal(first[7], 0);
});

test("partial immutable answer reads a frozen accessor once and keeps only its value", () => {
  const db = createDatabase();
  type Value = { readonly edit: number; readonly points: readonly number[]; readonly label: string };
  let current = 8;
  let reads = 0;
  let labels = 0;
  const call = db.register<number, Value, never>({
    name: "accessors", identity: () => "line", key: (input) => input, frozen: true,
    execute(_context, { input: edit }, previous) {
      const points = new Array<number>(1024).fill(8);
      if (edit === 0) return { success: true, value: { edit, points, label: "8" } };
      if (edit === 2) return {
        success: true,
        value: Object.freeze({
          edit, points: previous!.points, get label() { ++labels; return String(current); },
        }),
      };
      Object.defineProperty(points, 7, { enumerable: true, get() { ++reads; return current; } });
      Object.freeze(points);
      const value = Object.freeze({
        edit, points, get label() { ++labels; return String(current); },
      });
      return { success: true, value };
    },
  });
  const at = (input: number) => {
    const result = read(db, (context) => call(context, { input }));
    assert.ok(result.success);
    return result.value;
  };
  const old = at(0);
  const next = at(1);
  assert.notEqual(next.points, old.points);
  assert.deepEqual(next.points, old.points);
  assert.equal(Object.getOwnPropertyDescriptor(next.points, 7)?.get, undefined);
  assert.equal(Object.getOwnPropertyDescriptor(next, "label")?.get, undefined);
  current = 42;
  assert.equal(at(1).points[7], 8);
  assert.equal(at(1).label, "8");
  assert.equal(old.points[7], 8);
  assert.deepEqual([reads, labels], [1, 1]);
  const scalar = at(2);
  current = 100;
  assert.equal(scalar.points, next.points);
  assert.equal(scalar.label, "42");
  assert.equal(Object.getOwnPropertyDescriptor(scalar, "label")?.get, undefined);
  assert.deepEqual([reads, labels], [1, 2]);
  db.close();
  assert.equal(next.points[7], 8);
});

test("partial immutable answer strips unmeasured fields and copies sparse slots without calling array hooks", () => {
  const db = createDatabase();
  const hidden = Uint8Array.of(7);
  const secret = Symbol("bytes");
  const sibling = Object.freeze({ visible: 1 });
  const record = Object.freeze(Object.defineProperties({ sibling, [secret]: hidden }, {
    handle: { value: hidden },
    trap: { get() { return assert.fail("hidden getter"); } },
  }));
  const extra = Object.freeze(Object.assign([1, 2], { extra: hidden, [secret]: hidden }));
  const slots = new Array<number>(6);
  slots[1] = 3;
  let reads = 0;
  Object.defineProperties(slots, {
    3: { get() { ++reads; return 4; } },
    5: { value: 5 },
    slice: { get() { return assert.fail("slice was read"); } },
    constructor: { get() { return assert.fail("array species was read"); } },
  });
  Object.freeze(slots);
  const inherited = new Array<number>(2);
  Object.setPrototypeOf(inherited, Object.create(Array.prototype, {
    0: { get() { return assert.fail("inherited hole was read"); } },
  }));
  inherited[1] = 8;
  Object.freeze(inherited);
  const source = Object.freeze({ record, extra, slots, inherited });
  const call = db.register<number, typeof source, never>({
    name: "sparse", frozen: true, key: (input) => input,
    execute: () => ({ success: true, value: source }),
  });
  const answer = read(db, (context) => call(context, { input: 0 }));
  assert.ok(answer.success);
  const value = answer.value;
  assert.deepEqual(Reflect.ownKeys(value.record), ["sibling"]);
  assert.equal(value.record.sibling, sibling);
  assert.deepEqual(Reflect.ownKeys(value.extra), ["0", "1", "length"]);
  assert.deepEqual(value.extra, [1, 2]);
  assert.deepEqual(Reflect.ownKeys(value.slots), ["1", "3", "5", "length"]);
  assert.deepEqual(Object.keys(value.slots), ["1", "3", "5"]);
  assert.equal(Object.getOwnPropertyDescriptor(value.slots, 3)?.value, 4);
  assert.equal(value.slots[1], 3);
  assert.equal(value.slots[5], 5);
  assert.equal(Object.getPrototypeOf(value.inherited), Array.prototype);
  assert.equal(Object.hasOwn(value.inherited, 0), false);
  assert.equal(value.inherited[1], 8);
  assert.equal(reads, 1);
  assert.equal(db.store.charges.has(hidden.buffer), false);
  db.close();
});

test("partial immutable answer snapshots a non-frozen child before a frozen reader keeps it", () => {
  const db = createDatabase();
  let reads = 0;
  let label = "first";
  const child = query(db, "accessor", (context) => {
    const name = context.member("sequence", "kind")!.field("name")!.value!;
    return Object.freeze({ get label() { ++reads; return label; }, name });
  });
  const parent = db.register<string, { readonly label: string; readonly name: string }, never>({
    name: "snapshot-child", frozen: true,
    execute: (context) => ({ success: true, value: child(context, "") }),
  });
  const at = (name: string) => {
    assert.ok(db.submit("", [sequence("kind", name)]).success);
    const result = read(db, (context) => parent(context, { input: "" }));
    assert.ok(result.success);
    return result.value;
  };
  const before = at("a");
  label = "second";
  const after = at("b");
  label = "outside";
  db.close();
  assert.deepEqual(before, { label: "first", name: "a" });
  assert.deepEqual(after, { label: "second", name: "b" });
  assert.equal(reads, 2);
});

test("partial immutable answer preserves joins and splits between a value and its findings", () => {
  for (const projected of [false, true]) {
    const db = createDatabase();
    type Row = { readonly edit: number; readonly points: readonly number[] };
    const call = db.register<number, Row, "measurement">({
      name: "measurements", frozen: true, identity: () => "line",
      ...(projected && { key: (edit: number) => edit }),
      execute(_context, { input: edit }, before) {
        const points = new Array<number>(1024).fill(6);
        const measurement = edit === 1 ? before!.points : points;
        const finding = {
          domain: "compiler", kind: "measurement", producer: "measurements",
          path: "", segments: [], sources: [], iterations: [], expected: "", fix: "",
          reason: "measured", value: measurement,
        } as const;
        const value = { edit, points };
        return {
          success: true, value, warnings: [{ ...finding, severity: "warning" }],
        };
      },
    });
    const ask = (input: number) => {
      const result = read(db, (context) => call(context, { input }));
      assert.ok(result.success);
      return { points: result.value.points, measured: result.warnings![0]!.value };
    };
    const initial = ask(0);
    assert.equal(initial.measured, initial.points);
    const split = ask(1);
    assert.equal(split.measured, initial.points);
    assert.notEqual(split.points, split.measured);
    assert.deepEqual(split.points, split.measured);
    const joined = ask(2);
    assert.equal(joined.measured, joined.points);
    assert.equal(joined.points, split.points);
    assert.equal(ask(1).points, split.points);
    db.close();
    assert.equal(db.store.charges.size, 0);
    assert.equal(initial.measured, initial.points);
    assert.notEqual(split.points, split.measured);
    assert.equal(joined.points, joined.measured);
    assert.equal(joined.points[1023], 6);
  }
});

test("partial immutable answer reads an accessor before the edited field exactly once per revision", () => {
  const db = createDatabase();
  let calls = 0;
  let count = 3;
  const call = db.register<string, { readonly label: number; readonly edit: string }, never>({
    name: "snapshot", frozen: true,
    execute(context) {
      const edit = context.member("sequence", "source")!.field("name")!.value!;
      return { success: true, value: Object.freeze({
        get label() { ++calls; return count; }, edit,
      }) };
    },
  });
  const ask = (name: string) => {
    assert.ok(db.submit("", [sequence("source", name)]).success);
    const answer = read(db, (context) => call(context, { input: "" }));
    assert.ok(answer.success);
    assert.equal(Object.getOwnPropertyDescriptor(answer.value, "label")?.get, undefined);
    assert.equal(answer.value.edit, name);
    return answer.value;
  };
  const old = ask("one");
  const next = ask("two");
  count = 9;
  assert.equal(ask("two"), next);
  assert.equal(calls, 2);
  assert.equal(ask("three").label, 9);
  db.close();
  assert.equal(old.label, 3);
  assert.equal(next.label, 3);
  assert.equal(calls, 3);
});

test("partial immutable answer rolls back a failed replacement of an evicted child", () => {
  const db = createDatabase();
  const { store } = db;
  let calls = 0;
  let displays = 0;
  const child = db.register<string, { readonly points: readonly number[] }, never>({
    name: "evicted", frozen: true,
    execute(context) {
      ++calls;
      const size = Number(context.member("sequence", "size")!.field("name")!.value);
      const points = new Array<number>(size).fill(8);
      return { success: true, value: { points } };
    },
  });
  const length = query(db, "length", (context) => {
    ++displays;
    const result = child(context, { input: "" });
    assert.ok(result.success);
    return result.value.points.length;
  });
  const display = () => read(db, (context) => length(context, ""));
  assert.ok(db.submit("", [sequence("size", "1024")]).success);
  assert.equal(display(), 1024);
  const old = read(db, (context) => child(context, { input: "" }));
  assert.ok(old.success);
  const record = [...store.records.values()].find(({ query }) => query.name === "evicted");
  assert.ok(record && record.readers > 0);
  releaseAnswer(store, record);
  const { serial, digest } = record;
  assert.ok(digest);
  assert.ok(db.submit("", [sequence("size", "01024")]).success);
  const prior = { bytes: store.bytes, kept: store.kept.size, owners: store.charges.size };
  // The encoder looks up the new root only after it has been kept.
  const roots = new Set(store.kept.keys());
  const get = store.kept.get;
  store.kept.get = function (item) {
    if (!roots.has(item) && this.has(item)) throw new Error("interrupted encoding");
    return get.call(this, item);
  };
  try {
    assert.throws(display, /interrupted encoding/);
  } finally {
    store.kept.get = get;
  }
  assert.deepEqual({ bytes: store.bytes, kept: store.kept.size, owners: store.charges.size }, prior);
  assert.equal(record.answer, null);
  assert.equal(record.spine, null);
  assert.equal(record.serial, serial);
  assert.equal(record.digest, digest);
  assert.equal(display(), 1024);
  assert.equal(record.serial, serial);
  assert.deepEqual([calls, displays], [3, 1]);
  assert.ok(db.submit("", [sequence("size", "2048")]).success);
  assert.equal(display(), 2048);
  assert.equal(record.serial, serial + 1);
  assert.deepEqual([calls, displays], [4, 2]);
  db.close();
  assert.equal(old.value.points.length, 1024);
  assert.equal(old.value.points[1023], 8);
});

test("partial immutable answer changes revision when only the alias of an equal child changes", () => {
  const db = createDatabase();
  type Value = {
    readonly stable: { readonly points: readonly number[] };
    readonly other: readonly number[];
    readonly binary: readonly Uint8Array[];
  };
  const points = Object.freeze(new Array<number>(1024).fill(3));
  const stable = Object.freeze({ points });
  const call = db.register<string, Value, never>({
    name: "alias", frozen: true,
    execute: (context) => {
      const mode = context.member("sequence", "kind")!.field("name")!.value;
      const base = Uint8Array.of(0, 8, 8, 8, 0);
      const v = base.subarray(1, 3);
      return {
        success: true,
        value: {
          stable,
          other: mode === "split-list" ? points.slice() : points,
          binary: [v, mode === "split-view" ? base.subarray(2, 4) : v],
        },
      };
    },
  });
  let runs = 0;
  const observe = query(db, "identity", (context) => {
    ++runs;
    const answer = call(context, { input: "" });
    assert.ok(answer.success);
    const { stable, other, binary } = answer.value;
    return [stable.points === other, binary[0] === binary[1]];
  });
  for (const [mode, lists, views] of [
    ["both", true, true], ["split-list", false, true], ["both", true, true],
    ["split-view", true, false], ["both", true, true],
    ["split-view", true, false], ["split-list", false, true], ["both", true, true],
    ["same", true, true],
  ] as const) {
    if (runs >= 5) {
      const child = [...db.store.records.values()].find(({ query }) => query.name === "alias");
      assert.ok(child && child.readers > 0);
      releaseAnswer(db.store, child);
      assert.ok(child.digest);
      assert.equal(child.spine, null);
      assert.equal([...db.store.charges.keys()].filter((item) => item instanceof ArrayBuffer).length, 0);
    }
    assert.ok(db.submit("", [sequence("kind", mode)]).success);
    assert.deepEqual(read(db, (context) => observe(context, "")), [lists, views]);
    const result = read(db, (context) => call(context, { input: "" }));
    assert.ok(result.success);
    assert.equal(result.value.stable.points === result.value.other, lists);
    assert.equal(result.value.binary[0] === result.value.binary[1], views);
    const buffers = [...db.store.charges.keys()].filter((item) => item instanceof ArrayBuffer);
    assert.equal(buffers.length, views ? 1 : 2);
    for (const buffer of buffers) assert.equal(buffer.byteLength, 2);
  }
  assert.equal(runs, 8);
  db.close();
});

test("partial immutable answer preserves dictionary lookups through detachment, lending and eviction", () => {
  for (const projected of [false, true]) {
    const db = createDatabase();
    type Table = Record<string, Uint8Array>;
    const make = (mode: string): Table => {
      const value: Table = mode === "record" ? {} : Object.create(null);
      const bytes = Uint8Array.of(0, 9, 0).subarray(1, 2);
      Object.defineProperty(value, "__proto__", { value: bytes, enumerable: true });
      value.part = bytes;
      return value;
    };
    const byMode = db.register<string, Table, never>({
      name: "by-mode", frozen: true, key: (mode) => mode,
      execute: (_context, { input }) => ({ success: true, value: make(input) }),
    });
    const table = db.register<string, Table, never>({
      name: "table", frozen: true,
      execute(context) {
        const mode = context.member("sequence", "kind")!.field("name")!.value!;
        return projected ? byMode(context, { input: mode }) : { success: true, value: make(mode) };
      },
    });
    let runs = 0;
    const observe = query(db, "inherited", (context) => {
      ++runs;
      const answer = table(context, { input: "" });
      assert.ok(answer.success);
      return "toString" in answer.value;
    });
    for (const [index, mode] of ["dictionary", "record", "dictionary", "same", "record"].entries()) {
      if (index >= 2) {
        const child = [...db.store.records.values()].find(({ query }) => query.name === "table");
        assert.ok(child && child.readers > 0);
        releaseAnswer(db.store, child);
        assert.ok(child.digest);
      }
      assert.ok(db.submit("", [sequence("kind", mode)]).success);
      assert.equal(read(db, (context) => observe(context, "")), mode === "record");
      const result = read(db, (context) => table(context, { input: "" }));
      assert.ok(result.success);
      assert.equal(Object.getPrototypeOf(result.value), mode === "record" ? Object.prototype : null);
      assert.equal(result.value["__proto__"], result.value.part);
      assert.ok(result.value.part);
      assert.deepEqual(result.value.part, Uint8Array.of(9));
      result.value.part[0] = 0;
      const again = read(db, (context) => table(context, { input: "" }));
      assert.ok(again.success);
      assert.deepEqual(again.value.part, Uint8Array.of(9));
    }
    assert.equal(runs, 4);
    db.close();
  }
});

test("partial immutable answer keeps value owners without the warnings of a released child", () => {
  const db = createDatabase();
  type Value = { readonly edit: number; readonly points: readonly number[] };
  const child = db.register<number, Value, "note">({
    name: "child", key: (edit) => edit, identity: () => "line", frozen: true,
    execute: (_context, { input }) => ({
      success: true, value: { edit: input, points: new Array<number>(1024).fill(12) },
      warnings: [{
        domain: "compiler", kind: "note", producer: "child", severity: "warning",
        path: "", segments: [], sources: [], iterations: [], expected: "", value: input, fix: "",
        reason: "x".repeat(8192),
      }],
    }),
  });
  const parent = db.register<number, Value, never>({
    name: "parent", frozen: true,
    execute: (context, key) => {
      const got = child(context, key);
      assert.ok(got.success);
      return { success: true, value: got.value };
    },
  });
  const first = read(db, (context) => child(context, { input: 0 }));
  assert.ok(first.success);
  const kept = read(db, (context) => parent(context, { input: 1 }));
  assert.ok(kept.success);
  assert.equal(kept.value.points, first.value.points);
  assert.equal(kept.warnings, undefined);
  const { store } = db;
  const before = store.bytes;
  for (const record of [...store.records.values()])
    if (record.query.name === "child") releaseRecord(store, record);
  assert.ok(before - store.bytes >= 2 * 2 * 8192);
  assert.deepEqual(store.charges.get(first.value.points), { references: 1, bytes: 8192 });
  assert.equal(read(db, (context) => parent(context, { input: 1 })).value, kept.value);
  for (const record of [...store.records.values()]) releaseRecord(store, record);
  assert.equal(store.bytes, 0);
  assert.equal(store.kept.size, 0);
  assert.equal(store.charges.size, 0);
  assert.equal(store.partDigests.size, 0);
  db.close();
  assert.equal(first.warnings![0]!.reason.length, 8192);
  assert.equal(kept.value.points[1023], 12);
});

/** The charge of each buffer that a store holds. */
const buffersOf = ({ store }: IDatabase) =>
  [...store.charges].filter(([owner]) => owner instanceof ArrayBuffer).map(([, charge]) => ({ ...charge }));

test("partial answer holds an unchanged whole buffer once, and a zero of the other sign needs its own", () => {
  for (const size of [1024, 2048])
    for (const [frozen, projected] of [[true, false], [true, true], [false, true]] as const)
      for (const mode of ["fresh", "handed on", "negative zero"] as const) {
        type Value = { readonly edit: number; readonly data: Float64Array };
        const db = createDatabase();
        const { store } = db;
        const sources: Float64Array[] = [];
        const call = db.register<number, Value, never>({
          name: "buffer", frozen, identity: () => "unit", ...(projected && { key: (edit: number) => edit }),
          execute(_context, { input: edit }, before) {
            if (mode === "handed on" && before) return { success: true, value: { edit, data: before.data } };
            const data = Float64Array.from({ length: size }, (_, i) => i);
            if (mode === "negative zero" && edit === 1) data[0] = -0;
            sources.push(data);
            return { success: true, value: { edit, data } };
          },
        });
        const at = (input: number): Value => {
          const answer = read(db, (context) => call(context, { input }));
          assert.ok(answer.success);
          return answer.value;
        };
        const bytes = 8 * size;
        const shared = mode !== "negative zero";
        const zero = shared ? 0 : -0;
        const first = at(0);
        assert.deepEqual(buffersOf(db), [{ bytes, references: 1 }]);
        const initial = db.memory().retained;
        const next = at(1);
        assert.deepEqual(buffersOf(db), shared
          ? [{ bytes, references: 2 }]
          : [{ bytes, references: 1 }, { bytes, references: 1 }]);
        assert.equal(db.memory().retained - initial < bytes, shared);
        assert.ok(Object.is(next.data[0], zero) && Object.is(first.data[0], 0));

        // Neither who asked nor who computed the equal copy can write into what the store holds.
        assert.notEqual(next.data.buffer, first.data.buffer);
        for (const { data } of [first, next]) assert.equal(store.charges.has(data.buffer), false);
        next.data.fill(9);
        if (mode === "fresh") {
          assert.equal(store.charges.has(sources[1]!.buffer), false);
          sources[1]!.fill(5);
        }
        for (const [edit, start] of [[1, zero], [0, 0]] as const) {
          const { data } = at(edit);
          assert.ok(data.every((value, i) => Object.is(value, i === 0 ? start : i)));
        }
        assert.equal(sources.length, mode === "handed on" ? 1 : 2);

        const [one, other, ...none] = [...store.records.values()];
        assert.ok(one && other && none.length === 0);
        releaseRecord(store, one);
        assert.deepEqual(buffersOf(db), [{ bytes, references: 1 }]);
        releaseRecord(store, other);
        assert.deepEqual([store.bytes, store.charges.size, store.kept.size], [0, 0, 0]);
        db.close();
        assert.ok(first.data.every((value, i) => value === i));
      }
});

test("partial answer keeps apart what an edit splits and together what it joins, also in buffers", () => {
  for (const projected of [false, true]) {
    type Value = { readonly edit: number; readonly pair: readonly [Float64Array, Float64Array] };
    const db = createDatabase();
    const make = () => new Float64Array(1024).fill(4);
    const call = db.register<number, Value, never>({
      name: "pair", frozen: true, identity: () => "unit", ...(projected && { key: (edit: number) => edit }),
      execute(_context, { input: edit }, before) {
        const v = make();
        // The third edit names the last buffer again beside a fresh one that equals it.
        const w = edit === 1 || edit === 4 ? make() : edit === 3 ? before!.pair[0] : v;
        return { success: true, value: { edit, pair: [v, w] } };
      },
    });
    for (const [edit, one] of [true, false, true, false, false, true].entries()) {
      const answer = read(db, (context) => call(context, { input: edit }));
      assert.ok(answer.success);
      const { pair } = answer.value;
      assert.equal(pair[0] === pair[1], one);
      for (const data of pair) assert.deepEqual(data, make());
      const record = [...db.store.records.values()].find(({ key }) => key.input === edit)!;
      const value = record.answer!.value as object;
      assert.ok(record.owners.answer.has(value));
      const held = [...db.store.kept.get(value)!.owners.keys()].filter((owner) => owner instanceof ArrayBuffer);
      assert.equal(held.length, one ? 1 : 2);
    }
    db.close();
    assert.equal(db.store.charges.size, 0);
  }
});

test("partial answer never shares a buffer of several views or a part of one", () => {
  for (const projected of [false, true])
    for (const mode of ["whole", "parts"] as const) {
      const size = 1024;
      type Value = { readonly edit: number; readonly one: Float64Array; readonly two: Float64Array | Uint8Array };
      const db = createDatabase();
      const call = db.register<number, Value, never>({
        name: "views", frozen: true, identity: () => "unit", ...(projected && { key: (edit: number) => edit }),
        execute(_context, { input: edit }) {
          const all = Float64Array.from({ length: size }, (_, i) => i);
          return {
            success: true,
            value: mode === "whole"
              ? { edit, one: all, two: new Uint8Array(all.buffer) }
              : { edit, one: all.subarray(1), two: all.subarray(0, size - 1) },
          };
        },
      });
      for (const input of [0, 1]) {
        const answer = read(db, (context) => call(context, { input }));
        assert.ok(answer.success);
        const { one, two } = answer.value;
        assert.deepEqual([one[1], two.length], mode === "whole" ? [1, 8 * size] : [2, size - 1]);
        one.fill(0);
      }
      const bytes = mode === "whole" ? 8 * size : 8 * (size - 1);
      const each = mode === "whole" && !projected ? 1 : 2;
      assert.deepEqual(buffersOf(db), Array.from({ length: 2 * each }, () => ({ bytes, references: 1 })));
      db.close();
    }
});

test("partial answer that is a view keeps its charge and its content key when only a warning changes", () => {
  for (const projected of [false, true]) {
    const db = createDatabase();
    const { store } = db;
    const call = db.register<number, Float64Array, "note">({
      name: "bare", frozen: true, identity: () => "unit", ...(projected && { key: (edit: number) => edit }),
      execute(_context, { input: edit }) {
        const data = new Float64Array(1024).fill(edit === 2 ? 3 : 2);
        return {
          success: true, value: data,
          warnings: [{
            domain: "compiler", kind: "note", producer: "bare", severity: "warning",
            path: "", segments: [], sources: [], iterations: [], expected: "", fix: "",
            reason: `${edit}`, value: edit,
          }],
        };
      },
    });
    const ask = (input: number) => {
      const answer = read(db, (context) => call(context, { input }));
      assert.ok(answer.success);
      const record = [...store.records.values()].find(({ key }) => key.input === input)!;
      return { data: answer.value, noted: answer.warnings![0]!.value, record, held: record.answer!.value as object };
    };
    const [first, next] = [ask(0), ask(1)];
    assert.equal(next.held, first.held);
    assert.deepEqual([first.noted, next.noted], [0, 1]);
    // Both records hold the view, and the view alone holds its buffer.
    assert.equal(store.charges.get(next.held)!.references, 2);
    assert.deepEqual(buffersOf(db), [{ bytes: 8192, references: 1 }]);
    // The value does not hold what only its warnings hold.
    assert.deepEqual([...store.kept.get(next.held)!.owners.values()].sort((a, b) => a - b), [8, 8192]);
    releaseRecord(store, first.record);
    assert.ok(store.kept.has(next.held));
    assert.equal(store.charges.get(next.held)!.references, 1);
    assert.deepEqual(buffersOf(db), [{ bytes: 8192, references: 1 }]);
    const changed = ask(2);
    assert.notEqual(changed.held, next.held);
    assert.equal(changed.data[0], 3);
    assert.equal(changed.noted, 2);
    for (const record of [...store.records.values()]) releaseRecord(store, record);
    assert.deepEqual([store.bytes, store.charges.size, store.kept.size], [0, 0, 0]);
    db.close();
  }
});

test("partial answer looks for its earlier lists around a kept answer, and never inside it", () => {
  for (const count of [8, 16]) {
    type Child = { readonly rows: readonly object[]; readonly points: readonly number[] };
    type Parent = { readonly id: number; readonly own: readonly number[]; readonly child: Child; readonly again: readonly number[] };
    const db = createDatabase();
    let listed = 0;
    const rows: readonly object[] = Array.from({ length: count }, (_, at) =>
      new Proxy(Object.freeze({ at }), {
        ownKeys(target) {
          ++listed;
          return Reflect.ownKeys(target);
        },
      }));
    const list = (): number[] => Array.from({ length: 1024 }, (_, i) => i);
    const child = db.register<number, Child, never>({
      name: "child", frozen: true, execute: () => ({ success: true, value: { rows, points: list() } }),
    });
    const parent = db.register<number, Parent, never>({
      name: "parent", frozen: true, identity: () => "unit",
      execute: (context, { input: id }) => {
        const made = child(context, { input: 0 });
        assert.ok(made.success);
        // The list of the child stands beside it once more, so it may not stand for the fresh one.
        return { success: true, value: { id, own: list(), child: made.value, again: made.value.points } };
      },
    });
    const at = (input: number): Parent => {
      const answer = read(db, (context) => parent(context, { input }));
      assert.ok(answer.success);
      return answer.value;
    };
    const first = at(1);
    listed = 0;
    const next = at(2);
    assert.equal(listed, 0);
    assert.equal(next.own, first.own);
    assert.equal(next.child, first.child);
    assert.equal(next.again, next.child.points);
    assert.notEqual(next.own, next.again);
    db.close();
  }
});

test("partial immutable answer describes no slot of the list that the store froze", () => {
  for (const size of [1024, 2048]) {
    type Value = { readonly edit: number; readonly points: readonly number[] };
    const db = createDatabase();
    let described = 0;
    const list = (): number[] => Array.from({ length: size }, (_, i) => i);
    const held: readonly number[] = new Proxy(Object.freeze(list()), {
      getOwnPropertyDescriptor(target, name) {
        ++described;
        return Reflect.getOwnPropertyDescriptor(target, name);
      },
    });
    const call = db.register<number, Value, never>({
      name: "frozen-slots", frozen: true, identity: () => "unit",
      execute: (_context, { input: edit }) => ({
        success: true, value: { edit, points: edit === 0 ? held : list() },
      }),
    });
    const at = (input: number): Value => {
      const answer = read(db, (context) => call(context, { input }));
      assert.ok(answer.success);
      return answer.value;
    };
    assert.equal(at(0).points, held);
    described = 0;
    assert.equal(at(1).points, held);
    // One look at the first slot, and `Object.isFrozen` at each slot and the length.
    assert.ok(described <= size + 2, `${described} descriptors of ${size} slots`);
    db.close();
  }
});

test("an answer is frozen in the walk that measures it, and what a child froze is not walked again", () => {
  type Leaf = { readonly at: number; readonly data?: Uint8Array };
  type Child = { readonly rows: readonly Leaf[] };
  type Parent = { readonly id: number; readonly child: Child; readonly lists: ReadonlyMap<string, readonly Leaf[]> };
  const work = (count: number, data: boolean): readonly number[] => {
    const db = createDatabase();
    let listed = 0;
    // A frozen record keeps its identity in the store, so each look at its fields can be counted.
    const rows: readonly Leaf[] = Array.from({ length: count }, (_, at) =>
      new Proxy(Object.freeze({ at, ...(data && { data: new Uint8Array([at]) }) }), {
        ownKeys(target) {
          ++listed;
          return Reflect.ownKeys(target);
        },
      }));
    const child = db.register<number, Child, never>({
      name: "child", frozen: true,
      execute: () => ({ success: true, value: { rows } }),
    });
    const parent = db.register<number, Parent, never>({
      name: "parent", frozen: true,
      execute: (context, { input: id }) => {
        const made = child(context, { input: 0 });
        assert.ok(made.success);
        return { success: true, value: { id, child: made.value, lists: new Map([["own", [{ at: id }]]]) } };
      },
    });
    read(db, (context) => child(context, { input: 0 }));
    const first: number = listed;
    listed = 0;
    const answers = [1, 2, 3].map((input) => read(db, (context) => parent(context, { input })));
    const later: number = listed;
    for (const [i, answer] of answers.entries()) {
      assert.ok(answer.success);
      const { child: held, lists } = answer.value;
      assert.deepEqual(held.rows.map(({ at }) => at), Array.from({ length: count }, (_, at) => at));
      assert.ok(Object.isFrozen(lists.get("own")![0]));
      // What can change is lent as a copy each time, and the rest as it is kept.
      assert.equal(held === (answers[0] as typeof answer).value.child, !data || i === 0);
      if (data) held.rows[1]!.data![0] = 99;
    }
    const again = read(db, (context) => parent(context, { input: 1 }));
    assert.ok(again.success);
    assert.equal(again.value.child.rows[1]!.data?.[0], data ? 1 : undefined);
    db.close();
    return [first, later];
  };
  for (const count of [8, 16]) {
    // One look tells whether the row is frozen, and one lists all its names, with those that hide.
    assert.deepEqual(work(count, false), [2 * count, 0]);
    // A row with a buffer is copied in the same walk. Each later answer lends copies of what is kept.
    assert.deepEqual(work(count, true), [2 * count, 0]);
  }
});

test("an answer that is promised to be settled is kept as it was built, and one without a promise is copied", () => {
  for (const frozen of [false, true]) {
    const charged: number[] = [];
    for (const settled of [false, true]) {
      type Made = {
        readonly points: readonly number[];
        readonly faces: readonly (readonly { readonly x: number; readonly y: number }[])[];
        readonly label: string;
      };
      const db = createDatabase();
      const corner = { x: 1, y: 2 };
      const made: Made = {
        points: Array.from({ length: 40 }, (_, i) => i),
        faces: [[corner], [corner], [corner]],
        label: "a",
      };
      const child = db.register<string, Made, never>({
        name: "made", frozen, settled, execute: () => ({ success: true, value: made }),
      });
      const kept = (context: Parameters<typeof child>[0]): Made => {
        const answer = child(context, { input: "" });
        assert.ok(answer.success);
        return answer.value;
      };
      // A query that promises nothing takes over what the first one kept, without a further copy.
      const taker = query(db, "taker", (context): Pick<Made, "faces"> => ({ faces: kept(context).faces }));
      const same = query(db, "same", (context): readonly boolean[] => {
        const { points, faces } = kept(context);
        return [
          kept(context) === made, points === made.points, faces === made.faces,
          faces.every(([one]) => one === faces[0]![0]), taker(context, "").faces === faces, Object.isFrozen(faces[0]![0]),
        ];
      });
      assert.deepEqual(read(db, (context) => same(context, "")), [settled, settled, settled, true, true, frozen]);
      charged.push(db.store.bytes);
      // Whoever reads from outside still gets what the session does not depend on.
      const lent = read(db, kept);
      assert.deepEqual(lent, made);
      if (!frozen) {
        (lent.points as number[])[0] = 9;
        assert.equal(read(db, kept).points[0], 0);
      }
      db.close();
    }
    // A small part that several places name counts at each of them, and once where a copy had to be remembered.
    assert.equal(charged[1]! - charged[0]!, 2 * 16);
  }
});

test("a settled answer that equals the one before is read by the comparison alone", () => {
  for (const settled of [false, true]) {
    const db = createDatabase();
    const reads: number[] = [];
    let kept = 0;
    const letters = db.register<string, { readonly count: number }, never>({
      name: "letters", settled,
      execute: (context) => {
        const name: string = context.member("sequence", "a")!.field("name")!.value!;
        const run: number = reads.push(0) - 1;
        return { success: true, value: { get count(): number { ++reads[run]!; return name.length; } } };
      },
    });
    const taken = query(db, "taken", (context) => {
      ++kept;
      return letters(context, { input: "" }).value!.count;
    });
    for (const [name, count] of [["red", 3], ["tan", 3], ["blue", 4]] as const) {
      assert.ok(db.submit("", [sequence("a", name)]).success);
      assert.equal(read(db, (context) => taken(context, "")), count);
    }
    assert.equal(reads[1], 1);
    // The equal answer left the object and the number of the one before, and the other one did not.
    assert.equal(kept, 2);
    db.close();
  }
});

test("an answer behind a projected key is copied unless it is promised to be settled", () => {
  for (const settled of [false, true]) {
    const db = createDatabase();
    const made = { points: [1, 2, 3], box: { width: 1 } };
    const call = db.register<number, typeof made, never>({
      name: "keyed", settled, key: () => 0, execute: () => ({ success: true, value: made }),
    });
    const same = query(db, "same", (context): readonly boolean[] => {
      const { value } = call(context, { input: 5 });
      return [value === made, value!.points === made.points, value!.box === made.box];
    });
    assert.deepEqual(read(db, (context) => same(context, "")), [settled, settled, settled]);
    const lent = read(db, (context) => call(context, { input: 5 }).value!);
    assert.notEqual(lent.points, made.points);
    assert.deepEqual(lent, made);
    db.close();
  }
});

test("a broken promise is no refusal, since the accessor stays one in the kept answer", () => {
  const db = createDatabase();
  let reads = 0;
  const call = db.register<string, { readonly count: number }, never>({
    name: "broken", settled: true,
    execute: () => ({ success: true, value: { get count(): number { return ++reads; } } }),
  });
  const twice = query(db, "twice", (context): readonly number[] => {
    const answer = call(context, { input: "" });
    assert.ok(answer.success);
    return [answer.value.count, answer.value.count];
  });
  const [first, second] = read(db, (context) => twice(context, ""));
  assert.equal(second, first! + 1);
  db.close();
});

test("partial answer copies a mutable part once and describes a frozen part once, whoever takes it over", () => {
  for (const size of [64, 128])
    for (const frozen of [false, true]) {
      type Part = { readonly points: readonly number[]; readonly label: string };
      const db = createDatabase();
      const seen = { described: 0, listed: 0, read: 0, labels: 0 };
      const watch = <ItemT extends object>(item: ItemT): ItemT => new Proxy(item, {
        get(target, name, receiver) {
          if (typeof name === "string" && /^\d+$/u.test(name)) ++seen.read;
          return Reflect.get(target, name, receiver);
        },
        getOwnPropertyDescriptor(target, name) {
          ++seen.described;
          return Reflect.getOwnPropertyDescriptor(target, name);
        },
        ownKeys(target) {
          ++seen.listed;
          return Reflect.ownKeys(target);
        },
      });
      const source: number[] = Array.from({ length: size }, (_, i) => i);
      if (frozen) Object.freeze(source);
      const points: readonly number[] = watch(source);
      const part = {
        points, get label(): string { return `${++seen.labels}`; },
      };
      const child = query(db, "part", (): Part => part);
      const parent = query(db, "whole", (context, id): { readonly id: string; readonly points: readonly number[] } =>
        ({ id, points: child(context, "").points }));
      // Whoever reads from outside gets a copy of what is not frozen, so only a query sees the kept object.
      const shared = query(db, "shared", (context): boolean =>
        ["a", "b"].every((id) => parent(context, id).points === child(context, "").points));
      const held: Part = read(db, (context) => child(context, ""));
      assert.deepEqual(held.points, Array.from({ length: size }, (_, i) => i));
      assert.deepEqual([held.label, held.label, seen.labels], ["1", "1", 1]);
      // Only a frozen list is worth a look at every slot, because it then needs no copy.
      if (frozen) assert.ok(seen.described >= size && seen.listed > 0);
      else {
        assert.deepEqual([seen.described, seen.listed, seen.read], [0, 0, size]);
        source[0] = 100;
        assert.equal(read(db, (context) => child(context, "")).points[0], 0);
      }
      seen.described = seen.listed = 0;
      assert.ok(read(db, (context) => shared(context, "")));
      assert.deepEqual([seen.described, seen.listed], [0, 0]);
      db.close();
    }
});

test("opaque equals is invoked only on two successes and never on opaque fallback previews (#8732)", (): void => {
  const db = createDatabase();
  try {
    let equalsCalls: number = 0;
    let downstreamRuns: number = 0;
    const fixedError = {
      domain: "compiler" as const,
      producer: "opaque.preview",
      kind: "range" as const,
      severity: "error" as const,
      path: "" as const,
      segments: [] as const,
      sources: [] as const,
      iterations: [] as const,
      value: null,
      expected: "Valid rows",
      reason: "Rows are unavailable.",
      fix: "Supply valid rows.",
    };
    const warn = (reason: string) => ({
      ...fixedError,
      severity: "warning" as const,
      reason,
    });
    const op = db.register<
      null,
      { readonly rows: readonly number[] },
      "range",
      { readonly preview: number }
    >({
      name: "opaque.preview",
      opaque: true,
      equals(before, after) {
        ++equalsCalls;
        // Intentionally accesses `rows.length` which only exists on `Value`, never on `Fallback`.
        return before.rows.length === after.rows.length;
      },
      execute(context) {
        const mode: string = context.member("sequence", "a")?.field("name")?.value ?? "";
        if (mode.startsWith("fail:")) {
          return {
            success: false,
            value: { preview: Number(mode.slice(5)) },
            errors: [fixedError],
          };
        }
        const [rawCount, note] = mode.split("|");
        const count = Number(rawCount);
        return {
          success: true,
          value: { rows: Array.from({ length: count }, (_, i) => i) },
          ...(note ? { warnings: [warn(note)] } : {}),
        };
      },
    });
    const reader = db.register<null, string, never>({
      name: "opaque.previewReader",
      execute(context) {
        ++downstreamRuns;
        const res = op(context, { input: null });
        return {
          success: true,
          value: res.success
            ? `ok:${res.value.rows.length}:${res.warnings?.[0]?.reason ?? ""}`
            : `fail:${res.value.preview}`,
        };
      },
    });

    // Two failed opaque previews must never call `equals` (would throw accessing `.rows.length`) and must notify downstream.
    assert.ok(db.submit("", [sequence("a", "fail:1")]).success);
    assert.equal(read(db, (c) => reader(c, { input: null }).value), "fail:1");
    assert.equal(equalsCalls, 0);
    assert.equal(downstreamRuns, 1);

    assert.ok(db.submit("", [sequence("a", "fail:2")]).success);
    assert.equal(read(db, (c) => reader(c, { input: null }).value), "fail:2");
    assert.equal(equalsCalls, 0);
    assert.equal(downstreamRuns, 2);

    // Recovery from failure to success never calls `equals` and notifies downstream.
    assert.ok(db.submit("", [sequence("a", "2|w1")]).success);
    assert.equal(read(db, (c) => reader(c, { input: null }).value), "ok:2:w1");
    assert.equal(equalsCalls, 0);
    assert.equal(downstreamRuns, 3);

    // Two successes with equal warnings and equal rows.length invoke `equals` once and backdate downstream.
    assert.ok(db.submit("", [sequence("a", "2|w1")]).success);
    // Force an actual input change with same row count + same warning.
    assert.ok(db.submit("", [sequence("a", "02|w1")]).success);
    assert.equal(read(db, (c) => reader(c, { input: null }).value), "ok:2:w1");
    assert.equal(equalsCalls, 1);
    assert.equal(downstreamRuns, 3);

    // Warning-only change on success invalidates downstream without false backdating.
    assert.ok(db.submit("", [sequence("a", "2|w2")]).success);
    assert.equal(read(db, (c) => reader(c, { input: null }).value), "ok:2:w2");
    assert.equal(equalsCalls, 1);
    assert.equal(downstreamRuns, 4);
  } finally {
    db.close();
  }
});
