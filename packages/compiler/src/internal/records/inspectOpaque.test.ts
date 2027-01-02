import assert from "node:assert/strict";
import { types } from "node:util";
import vm from "node:vm";
import { test } from "vitest";

import { box } from "../test/box";
import { read } from "../test/read";
import { createDatabase } from "./createDatabase";
import { collectionKind } from "./inputs/collectionKind";
import { isArrayBuffer } from "./inputs/isArrayBuffer";
import { inspectOpaque } from "./inspectOpaque";
import { releaseRecord } from "./releaseRecord";
import { replaceOwners } from "./replaceOwners";

test.each([8, 12, 16])("attributes opaque warning visits for %i rows per actor", (count) => {
  for (const rigs of [[0], [0, 0], [0, 1]]) measureWarnings(count, rigs);
});

/** Track aliases outside the inspected objects. One enumeration may have several paths. */
function measureWarnings(count: number, rigs: number[]): void {
  const db = createDatabase({ brands: types });
  const ownKeys = Reflect.ownKeys;
  const kept = db.store.opaqueKept;
  const get = kept.get;
  const labels = new Map<object, { id: number; paths: Set<string>; first?: string }>();
  const events: { id: number; first: string; paths: Set<string> }[] = [];
  const lookups: { item: object; hit: boolean }[] = [];
  const sources = new Map<number, ReturnType<typeof makeSource>>();
  function makeSource() {
    return Array.from({ length: count }, (_, i) => ({
      domain: "compiler" as const, producer: "test.played", kind: "range" as const,
      severity: "warning" as const, path: "" as const, segments: [i],
      sources: [] as const, iterations: [] as const, value: i,
      expected: "One sample", reason: "Two samples", fix: "Choose one sample",
    }));
  }
  const warnings = rigs.flatMap((rig, actor) => {
    const rows = sources.get(rig) ?? makeSource();
    sources.set(rig, rows);
    const here = ["bodies", actor, "rig"];
    return rows.map((row) => ({
      ...row, segments: here, causes: [{ ...row, via: [{ segments: here }] }],
    }));
  });
  const value = { motion: [1, 2] };
  const answer = { success: true as const, value, warnings };
  const detached = structuredClone(warnings);
  let phase: string | undefined;
  let handles = 0;
  function tag(item: unknown, path: string): void {
    if (typeof item !== "object" || item === null) return;
    let label = labels.get(item);
    if (!label) labels.set(item, label = { id: labels.size, paths: new Set() });
    label.paths.add(path);
    for (const [key, child] of Object.entries(item)) tag(child, path + "." + key);
  }
  function start(name: string, wrapper: object): void {
    tag(wrapper, name);
    phase = name;
  }
  try {
    for (const [rig, rows] of sources) tag(rows, "rig." + rig);
    tag(value, "raw");
    Reflect.ownKeys = (item) => {
      // markHandle records a context before enumerating its bound operations.
      if (phase && db.store.handles.has(item)) ++handles;
      else if (phase) {
        const tag = labels.get(item);
        assert.ok(tag, "unclassified enumeration during " + phase);
        tag.first ??= phase;
        events.push({ id: tag.id, first: tag.first, paths: tag.paths });
      }
      return ownKeys(item);
    };
    kept.get = (item) => {
      const owners = get.call(kept, item);
      if (phase) lookups.push({ item, hit: owners !== undefined });
      return owners;
    };
    const played = db.register<null, typeof value, "range">({
      name: "test.played", opaque: true, borrowable: true, settled: true,
      execute() {
        start("child", answer);
        return answer;
      },
    });
    const forward = db.register<string, typeof value, "range">({
      name: "test.wrapped", opaque: true, borrowable: true,
      execute(context, { input }) {
        const held = played(context, { input: null });
        assert.ok(held.success);
        if (input === "hidden")
          Object.defineProperty(detached[0]!.causes[0]!.segments, Symbol(), { value: context });
        const made = input === "whole" ? held
          : input === "value" ? { success: true as const, value: held.value }
          : {
              success: true as const,
              value: held.value,
              warnings: input === "same" ? held.warnings!
                : input === "clone" || input === "hidden" ? detached : held.warnings!.slice(),
            };
        start(input, made);
        return made;
      },
    });
    function ask(input: string) {
      events.length = lookups.length = 0;
      return read(db, (context) => {
        // A retained read has no execute callback to start its measurement.
        phase = input;
        try {
          return input === "child" ? played(context, { input: null }) : forward(context, { input });
        } finally {
          phase = undefined;
        }
      });
    }
    const repeats = sources.size * 3 * count + rigs.length * (5 * count + 1);
    function check(name: string, first: number, repeated: number, raw: number): void {
      assert.equal(events.length, first + repeated, name);
      assert.equal(new Set(events.map((event) => event.id)).size, events.length, name);
      assert.equal(events.filter((event) => event.first === name).length, first, name);
      assert.equal(events.filter((event) => event.paths.has("raw")).length, raw, name);
      assert.equal(events.filter((event) => event.paths.has("raw.motion")).length, raw, name);
    }
    assert.equal(ask("child"), answer);
    assert.ok(handles > 0);
    check("child", repeats + 4, 0, 1);
    assert.equal(ask("whole"), answer);
    check("whole", 0, 0, 0);
    assert.deepEqual(lookups.filter(({ hit }) => hit).map(({ item }) => item), [value, answer]);
    assert.equal(ask("value").value, value);
    check("value", 1, 0, 0);
    assert.equal(ask("same").warnings, warnings);
    check("same", 1, repeats + 1, 0);
    const wrapped = ask("list");
    assert.equal(wrapped.warnings?.length, rigs.length * count);
    assert.notEqual(wrapped.warnings, warnings);
    check("list", 2, repeats, 0);
    assert.equal(events.filter(({ paths }) => [...paths].some((path) => path.startsWith("rig."))).length,
      sources.size * 3 * count);
    assert.equal(ask("list"), wrapped);
    check("retained", 0, 0, 0);
    assert.deepEqual(lookups, []);
    assert.deepEqual(ask("clone").warnings, warnings);
    check("clone", repeats + 2, 0, 0);
    assert.throws(() => ask("hidden"), /A query handle escaped/u);
  } finally {
    Reflect.ownKeys = ownKeys;
    kept.get = get;
    db.close();
  }
}

test.each([8, 16])("inspects %i projected parts through edit and undo without describing them again", (size) => {
  const db = createDatabase({ brands: types });
  const describe = Object.getOwnPropertyDescriptor;
  try {
    const projected = new Set<object>();
    let descriptors = 0;
    const query = db.register<null, { parts: readonly object[]; selected: readonly object[] }, never>({
      name: "test.opaqueProjection",
      opaque: true,
      execute(context) {
        const parts = context.member("model", "box")?.field("parts")?.value;
        assert.ok(parts);
        projected.add(parts);
        for (const part of parts) {
          projected.add(part);
          assert.ok(part.shape);
          projected.add(part.shape);
        }
        // This sibling is visited after the declaration, and must still be
        // inspected through descriptors without evaluating its getter.
        const sibling = Object.freeze({
          get secret() { throw new Error("Unexpected accessor call"); },
        });
        // An engine may return selected rows in a new list.
        return { success: true, value: { sibling, parts, selected: parts.slice() } };
      },
    });
    const scans: number[] = [];
    for (const width of [1, 2, 1]) {
      const parts = Array.from({ length: size }, (_, i) => ({
        ...box(i === size - 1 ? width : i + 1).parts[0]!, id: String(i),
      }));
      assert.ok(db.submit("", [{ ...box(), parts }]).success);
      descriptors = 0;
      Object.getOwnPropertyDescriptor = (item: object, key: PropertyKey) => {
        if (projected.has(item)) ++descriptors;
        return describe(item, key);
      };
      const answer = read(db, (context) => query(context, { input: null }));
      Object.getOwnPropertyDescriptor = describe;
      assert.ok(answer.success);
      assert.deepEqual(answer.value.parts, parts);
      assert.notEqual(answer.value.selected, answer.value.parts);
      assert.deepEqual(answer.value.selected, parts);
      scans.push(descriptors);
      const record = [...db.store.records.values()].find((item) => item.query.name === "test.opaqueProjection")!;
      assert.ok(record.answer);
      const bytes = inspectOpaque(db.store, record.answer, () => {});
      assert.equal(record.owners.answer.get(record.answer), bytes);
    }
    assert.deepEqual(scans, [0, 0, 0]);
  } finally {
    Object.getOwnPropertyDescriptor = describe;
    db.close();
  }
});

test.each([8, 16])("inspects %i shared result and finding rows once and forwards only value owners", (size) => {
  const db = createDatabase({ brands: types });
  try {
    let scans = 0;
    const rows = Array.from({ length: size }, (_, index) =>
      new Proxy([index, index + 1], {
        ownKeys(target) {
          ++scans;
          return Reflect.ownKeys(target);
        },
      }));
    const payload = new ArrayBuffer(256);
    const extra = new ArrayBuffer(128);
    const child = db.register<null, { rows: number[][]; payload: ArrayBuffer }, "range">({
      name: "test.resultWithMeasurements",
      opaque: true,
      borrowable: true,
      settled: true,
      execute() {
        const answer = {
          success: true as const,
          value: { rows, payload },
          warnings: rows.map((value, index) => ({
            domain: "compiler" as const, producer: "test.resultWithMeasurements",
            kind: "range" as const, severity: "warning" as const, path: "" as const,
            segments: [index], sources: [] as const, iterations: [] as const,
            value, expected: "One sample", reason: "Two samples", fix: "Choose one sample",
          })),
        };
        Object.defineProperty(answer, Symbol(), { value: extra });
        Object.defineProperty(answer, "computed", {
          enumerable: true,
          get() { throw new Error("Admission invoked an accessor"); },
        });
        return answer;
      },
    });
    const forward = db.register<number, object, "range">({
      name: "test.forwardResult",
      opaque: true,
      borrowable: true,
      execute(context, { input }) {
        const result = child(context, { input: null });
        assert.ok(result.success);
        assert.equal(result.warnings?.length, size);
        if (input === 0) {
          assert.equal(scans, size);
          return {
            success: true,
            value: result.value,
            warnings: [
              ...result.warnings!,
              { ...result.warnings![0]!, reason: "Forwarded measurement", value: [size] },
            ],
          };
        }
        return { success: true, value: result.value };
      },
    });
    for (let i = 0; i < size; ++i) {
      const result = read(db, (context) => forward(context, { input: i }));
      assert.ok(result.success);
      assert.equal(db.store.opaqueKept.get(result.value)?.has(extra), false);
      assert.equal(result.warnings?.length ?? 0, i === 0 ? size + 1 : 0);
      if (i === 0) assert.equal(result.warnings!.at(-1)!.reason, "Forwarded measurement");
    }
    // Each admission checks the mutable rows its findings expose. Siblings
    // forwarding only the value need no scans, nor does a retained read.
    assert.equal(scans, 2 * size);
    const held = read(db, (context) => forward(context, { input: 0 }));
    assert.ok(held.success);
    assert.equal(scans, 2 * size);
    // Each record owns the value. Only that value owns the payload.
    assert.equal(db.store.charges.get(held.value)?.references, size + 1);
    assert.equal(db.store.charges.get(held.value)?.children?.get(payload), 256);
    assert.deepEqual(db.store.charges.get(payload), { references: 1, bytes: 256 });
    assert.deepEqual(db.store.charges.get(extra), { references: 1, bytes: 128 });
    const original = [...db.store.records.values()].find((item) => item.query.name === "test.resultWithMeasurements")!;
    releaseRecord(db.store, original);
    assert.equal(db.store.charges.has(extra), false);
    assert.equal(db.store.charges.get(held.value)?.references, size);
    assert.deepEqual(db.store.charges.get(payload), { references: 1, bytes: 256 });
    assert.equal(db.store.opaqueKept.has(held.value), true);
    assert.equal(read(db, (context) => forward(context, { input: 0 })), held);
    assert.equal(scans, 2 * size);
  } finally {
    db.close();
  }
  assert.equal(db.store.bytes, 0);
});

test.each([4, 8])("forwarding %i settled warnings keeps their charge until the last answer is released", (size) => {
  for (const settled of [false, true]) checkForwarding(settled, size);
});

function checkForwarding(settled: boolean, size: number): void {
  const db = createDatabase();
  try {
    let visits = 0;
    const detail = new ArrayBuffer(128);
    const child = db.register<null, object, "range">({
      name: "test.settledWarnings",
      opaque: true,
      borrowable: true,
      settled,
      execute: () => ({
        success: true,
        value: {},
        warnings: Array.from({ length: size }, (_, index) => ({
          domain: "compiler" as const, producer: "test.settledWarnings",
          kind: "range" as const, severity: "warning" as const, path: "" as const,
          segments: [index], sources: [] as const, iterations: [] as const,
          value: new Proxy(Object.defineProperty([index], "detail", { value: detail }), {
            ownKeys(target) {
              ++visits;
              return Reflect.ownKeys(target);
            },
          }),
          expected: "One sample", reason: "Two samples", fix: "Choose one sample",
        })),
      }),
    });
    const forward = db.register<number, object, "range">({
      name: "test.forwardWarnings",
      opaque: true,
      borrowable: true,
      execute(context, { input }) {
        const answer = child(context, { input: null });
        if (input === 0) return answer;
        assert.ok(answer.success);
        const warning = answer.warnings![0]!;
        return {
          success: true, value: answer.value,
          warnings: [{ ...warning, value: Object.defineProperty([input], "hidden", { value: context }) }],
        };
      },
    });
    const result = read(db, (context) => forward(context, { input: 0 }));
    assert.ok(result.success);
    assert.deepEqual(result.warnings?.map(({ segments }) => segments[0]), Array.from({ length: size }, (_, i) => i));
    assert.equal(visits, settled ? size : 2 * size);
    assert.throws(() => read(db, (context) => forward(context, { input: 1 })), /A query handle escaped/u);
    const owners = [...db.store.records.values()].filter((record) => record.answer === result);
    assert.equal(owners.length, 2);
    assert.deepEqual(owners[0]!.owners.answer, owners[1]!.owners.answer);
    assert.equal(owners[0]!.owners.answer === owners[1]!.owners.answer, settled);
    assert.equal(db.store.opaqueKept.has(result.value), settled);
    if (settled) assert.equal(db.store.opaqueKept.get(result.value)!.has(detail), false);
    assert.deepEqual(db.store.charges.get(detail), { bytes: 128, references: 2 });
    releaseRecord(db.store, owners.find((record) => record.query.name === "test.settledWarnings")!);
    assert.deepEqual(db.store.charges.get(detail), { bytes: 128, references: 1 });
    releaseRecord(db.store, owners.find((record) => record.query.name === "test.forwardWarnings")!);
    assert.equal(db.store.charges.has(detail), false);
    assert.equal(db.store.opaqueKept.size, 0);
  } finally {
    db.close();
  }
}

test("a new warning must expose a hidden handle even when the value and detail were inspected before", () => {
  const db = createDatabase({ brands: types });
  try {
    let valueReads = 0;
    let detailReads = 0;
    const value = new Proxy({ count: 1 }, {
      ownKeys(target) {
        ++valueReads;
        return Reflect.ownKeys(target);
      },
    });
    const detail = new Proxy([1], {
      ownKeys(target) {
        ++detailReads;
        return Reflect.ownKeys(target);
      },
    });
    const hidden = Symbol("source");
    const source = db.register<null, typeof value, never>({
      name: "test.stableValue", opaque: true, borrowable: true, settled: true,
      execute: () => ({ success: true, value }),
    });
    const answer = db.register<number, typeof value, "range">({
      name: "test.repeatedDetail",
      opaque: true,
      borrowable: true,
      execute(context, { input }) {
        const held = source(context, { input: null });
        assert.ok(held.success);
        if (input === 2) Object.defineProperty(detail, hidden, { value: context, configurable: true });
        return {
          success: true,
          value: held.value,
          warnings: [{
            domain: "compiler", producer: "test.repeatedDetail", kind: "range",
            severity: "warning", path: "", segments: [input], sources: [], iterations: [],
            value: detail, expected: "Two samples", reason: "One sample", fix: "Add a sample",
          }],
        };
      },
    });
    const ask = (input: number) => read(db, (context) => answer(context, { input }));
    const first = ask(0);
    assert.ok(first.success);
    assert.equal(ask(1).value, first.value);
    assert.equal(ask(0), first);
    assert.deepEqual([valueReads, detailReads], [1, 2]);
    assert.throws(() => ask(2), /A query handle escaped/u);
    assert.deepEqual([valueReads, detailReads], [1, 3]);
    Reflect.deleteProperty(detail, hidden);
    assert.equal(ask(0), first);
    assert.deepEqual([valueReads, detailReads], [1, 3]);
  } finally {
    db.close();
  }
});

test("borrowable mutable values must expose later additions even under the same wrapper", () => {
  const db = createDatabase({ brands: types });
  try {
    let scans = 0;
    const value = new Proxy({ rows: new Map<number, object>() }, {
      ownKeys(target) {
        ++scans;
        return Reflect.ownKeys(target);
      },
    });
    const wrapper = { success: true as const, value };
    const query = db.register<number, typeof value, never>({
      name: "test.mutableValue", opaque: true, borrowable: true,
      execute(context, { input }) {
        if (input === 2) value.rows.set(input, context);
        return wrapper;
      },
    });
    const ask = (input: number) => read(db, (context) => query(context, { input }));
    assert.equal(ask(0), wrapper);
    assert.equal(ask(0), wrapper);
    assert.equal(scans, 1);
    assert.equal(ask(1), wrapper);
    assert.equal(scans, 2);
    assert.equal(db.store.opaqueKept.has(value), false);
    assert.equal(db.store.opaqueKept.has(wrapper), false);
    assert.throws(() => ask(2), /A query handle escaped/u);
    assert.equal(scans, 3);
  } finally {
    db.close();
  }
});

test("a direct owner table costs one link even after adoption by a nested answer", () => {
  const db = createDatabase();
  try {
    const { store } = db;
    const baseline = store.bytes;
    const buffer = new ArrayBuffer(128);
    const wrapper = { buffer };
    const direct = new Map<object, number>([[wrapper, 8], [buffer, buffer.byteLength]]);
    const nested = new Map<object, number>([[wrapper, 8]]);
    const empty = new Map<object, number>();
    const expected = baseline + 8 + 128 + 16;
    store.opaqueKept.set(wrapper, direct);
    replaceOwners(store, empty, direct);
    assert.equal(store.bytes, expected);
    assert.equal(store.charges.get(buffer)?.references, 1);
    replaceOwners(store, empty, direct);
    assert.equal(store.bytes, expected);
    assert.equal(store.charges.get(buffer)?.references, 2);
    replaceOwners(store, direct, nested);
    assert.equal(store.bytes, expected);
    assert.equal(store.charges.get(buffer)?.references, 2);
    replaceOwners(store, direct, empty);
    assert.equal(store.bytes, expected);
    assert.equal(store.charges.get(buffer)?.references, 1);
    replaceOwners(store, nested, empty);
    assert.equal(store.bytes, baseline);
    assert.equal(store.charges.has(buffer), false);
    assert.equal(store.opaqueKept.has(wrapper), false);
  } finally {
    db.close();
  }
});

test("a nested settled answer retains its backing after the last direct record leaves", () => {
  const db = createDatabase();
  try {
    const payload = new ArrayBuffer(256);
    const value = { payload };
    const wrapper = { success: true as const, value };
    const child = db.register<null, typeof value, never>({
      name: "test.nestedChild", opaque: true, borrowable: true, settled: true,
      execute: () => wrapper,
    });
    const parent = db.register<null, { nested: object }, never>({
      name: "test.nestedParent", opaque: true, borrowable: true, settled: true,
      execute: (context) => ({ success: true, value: { nested: child(context, { input: null }) } }),
    });
    const answer = read(db, (context) => parent(context, { input: null }));
    assert.ok(answer.success);
    assert.equal(answer.value.nested, wrapper);
    const records = [...db.store.records.values()];
    assert.equal(db.store.charges.get(wrapper)?.references, 2);
    assert.equal(db.store.charges.get(value)?.references, 2);
    assert.equal(db.store.charges.get(payload)?.references, 1);
    releaseRecord(db.store, records.find((record) => record.answer === wrapper)!);
    assert.equal(db.store.charges.get(wrapper)?.references, 1);
    assert.equal(db.store.charges.get(value)?.references, 1);
    assert.equal(db.store.charges.get(payload)?.bytes, 256);
    releaseRecord(db.store, records.find((record) => record.answer === answer)!);
    for (const item of [wrapper, value, payload]) assert.equal(db.store.charges.has(item), false);
    assert.equal(db.store.opaqueKept.size, 0);
  } finally {
    db.close();
  }
});

test("an opaque result cannot hide a query handle on its non-enumerable answer fields", () => {
  const db = createDatabase();
  try {
    const query = db.register<null, object, never>({
      name: "test.hiddenContext",
      opaque: true,
      borrowable: true,
      execute(context) {
        const answer = { success: true as const, value: {} };
        Object.defineProperty(answer, Symbol(), { value: context });
        return answer;
      },
    });
    assert.throws(() => read(db, (context) => query(context, { input: null })), /A query handle escaped/u);
    assert.equal(db.store.opaqueKept.size, 0);
  } finally {
    db.close();
  }
});

test("opaque buffer probes follow distinct storage even with multiple views and cycles", (): void => {
  const backing: ArrayBuffer = new ArrayBuffer(64);
  const typed: Uint8Array = new Uint8Array(backing, 8, 16);
  const view: DataView = new DataView(backing, 4, 8);
  const owner: object[] = [typed, view, typed, (): void => {}];
  owner.push(owner);
  const handles: WeakSet<object> = new WeakSet();
  const probes: object[] = [];
  const measure = (): number => inspectOpaque(
    { handles, kept: new Map() }, owner, (value: object): void => {
      probes.push(value);
    },
  );
  const first: number = measure();
  assert.equal(probes.length, 1);
  assert.equal(probes[0], backing);
  const other: ArrayBuffer = new ArrayBuffer(8);
  owner.push([new DataView(other)]);
  probes.length = 0;
  assert.ok(measure() > first);
  assert.equal(probes.length, 2);
  assert.ok(probes.includes(backing) && probes.includes(other));
  const handle: object = {};
  handles.add(handle);
  Object.defineProperty(view, Symbol(), { value: handle });
  assert.throws(measure, /A query handle escaped its request/u);
});

test("an opaque answer costs its values, and no collection is probed for a buffer", (): void => {
  const probes: object[] = [];
  const handles: WeakSet<object> = new WeakSet();
  const measure = (answer: unknown): number => {
    probes.length = 0;
    return inspectOpaque({ handles, kept: new Map() }, answer, (value: object): void => {
      probes.push(value);
    });
  };
  // Eight bytes for each value and reference, and two for each letter and digit.
  assert.equal(measure([1, true, null, undefined, "ab", 12n]), 8 + 6 * 8 + 4 + 4);
  assert.equal(measure(new Map<string, unknown>([["a", 1], ["bc", new Set([2, 3])]])), 8 + 4 * 8 + 6 + 2 * 8);
  assert.deepEqual(probes, []);
  // A record with a field is none, but an empty one may be a buffer under the prototype of a record.
  assert.equal(measure({ near: 1 }), 16);
  assert.deepEqual(probes, []);
  const hidden: object = Object.setPrototypeOf(new ArrayBuffer(8), Object.prototype) as object;
  assert.equal(measure([hidden]), 16);
  assert.deepEqual(probes, [hidden]);

  // A typed array costs its reference and that of its buffer, and each name beside its numbers.
  const numbers: Float64Array = new Float64Array(5);
  assert.equal(measure(numbers), 16);
  const handle: object = {};
  handles.add(handle);
  assert.equal(measure(Object.assign(numbers, { label: 1 })), 24);
  assert.throws(
    (): number => measure(Object.assign(numbers, { owner: handle })),
    /A query handle escaped its request/u,
  );
});


test("fields cannot hide a retained buffer or a query handle inside a collection", () => {
  for (const prototype of [null, Object.prototype]) {
    const hide = (one: object): object => Object.setPrototypeOf(Object.assign(one, { x: 2 }), prototype);
    const handle = {};
    const storage = hide(new ArrayBuffer(65536));
    const store = { handles: new WeakSet([handle]), kept: new Map() };
    const found: object[] = [];
    const account = (value: object) => inspectOpaque(store, value, (owner) => { found.push(owner); });
    assert.equal(account(storage), 16);
    assert.deepEqual(found, [storage]);
    assert.throws(() => account(hide(new Set([handle]))), /query handle escaped/u);
    assert.throws(() => account(hide(new Map([[handle, true]]))), /query handle escaped/u);
  }
});

test.each([8, 16])("inspects %i masked map entries without invoking their accessors", (count) => {
  for (const brands of [undefined, types]) {
    const forbidden = {};
    let reads = 0;
    const values = Array.from({ length: count }, (_, i) => ({
      get field(): never {
        ++reads;
        throw new Error("unreachable getter");
      },
      data: i === 0 ? forbidden : i,
    }));
    const hidden = Object.setPrototypeOf(
      Object.assign(new Map(values.map((entry, i) => [i, entry])), { x: 2 }),
      Object.prototype,
    );
    const store = { handles: new WeakSet([forbidden]), kept: new Map(), brands };
    assert.throws(() => inspectOpaque(store, hidden, () => {}), /query handle escaped/u);
    assert.equal(reads, 0);
  }
});

test.each([8, 16])("retains %i dates and checks hidden entries even under the same date prototype", (count) => {
  for (const brands of [undefined, types]) {
    const db = createDatabase(brands ? { brands } : {});
    let reads = 0;
    let runs = 0;
    const dates = Array.from({ length: count }, (_, i) => new Date(i));
    const bytes = new ArrayBuffer(count);
    const hidden = (item: object): object => {
      Object.defineProperty(item, Symbol.toStringTag, {
        get() {
          ++reads;
          throw new Error("a tag must not be read");
        },
      });
      return Object.setPrototypeOf(item, Date.prototype);
    };
    const ask = db.register<string, { readonly dates: Date[]; readonly extra: object }, never>({
      name: "test.retainedDates", opaque: true,
      execute(context, { input }) {
        ++runs;
        const owner = context.member("sequence", "calendar");
        assert.ok(owner);
        const extra = input === "map" ? new Map([[0, owner]]) : input === "set" ? new Set([owner]) : bytes;
        return { success: true, value: { dates, extra: hidden(extra) } };
      },
    });
    try {
      assert.ok(db.submit("", [{
        type: "sequence", id: "calendar", name: "calendar", rate: { numerator: 24, denominator: 1 }, entries: [],
      }]).success);
      const fetch = (input: string) => read(db, (context) => ask(context, { input }));
      const first = fetch("bytes");
      const again = fetch("bytes");
      assert.ok(first.success && again.success);
      assert.equal(first.value, again.value);
      assert.equal(runs, 1);
      assert.equal(db.store.charges.get(bytes)?.bytes, count);
      dates.forEach((date, i) => {
        assert.equal(first.value.dates[i], date);
        assert.equal(date.getTime(), i);
        assert.equal(db.store.charges.has(date), false);
      });
      for (const input of ["map", "set"])
        assert.throws(() => fetch(input), /query handle escaped/u);
      assert.equal(reads, 0);
      assert.equal(runs, 3);
    } finally {
      db.close();
    }
  }
});

test("opaque inspection skips store-verified immutable lists and subtrees in O(1) while still catching unverified escapes (R-C7)", (): void => {
  // Work-count guard on store.immutable + store.charges and store.verifiedPlain fast paths.
  let listDescriptorReads: number = 0;
  let plainDescriptorReads: number = 0;
  const rawList: number[] = Array.from({ length: 2048 }, (_, i) => i);
  Object.freeze(rawList);
  const proxiedList = new Proxy(rawList, {
    getOwnPropertyDescriptor(target, prop) {
      ++listDescriptorReads;
      return Reflect.getOwnPropertyDescriptor(target, prop);
    },
  });
  const rawPlain = Object.freeze({ a: "alpha", b: "beta", c: 42 });
  const proxiedPlain = new Proxy(rawPlain, {
    getOwnPropertyDescriptor(target, prop) {
      ++plainDescriptorReads;
      return Reflect.getOwnPropertyDescriptor(target, prop);
    },
  });
  const retained: [object, number | undefined][] = [];
  const store = {
    handles: new WeakSet<object>(),
    kept: new Map(),
    immutable: new WeakSet<object>([proxiedList, proxiedPlain]),
    charges: new Map<object, { readonly bytes: number; references: number }>([
      [proxiedList, { bytes: 2048 * 8, references: 1 }],
    ]),
    verifiedPlain: new WeakMap<object, number>([[proxiedPlain, 64]]),
  };
  const measured: number = inspectOpaque(
    store,
    { list: proxiedList, plain: proxiedPlain },
    (item, bytes) => {
      retained.push([item, bytes]);
    },
  );
  assert.equal(listDescriptorReads, 0);
  assert.equal(plainDescriptorReads, 0);
  assert.deepEqual(retained, [[proxiedList, 2048 * 8]]);
  assert.equal(measured, 8 + 8 + 8 + 64);

  // Negative control: an unverified frozen object holding a query handle still walks and throws.
  const handle = {};
  store.handles.add(handle);
  const unverified = Object.freeze({ [Symbol("leak")]: handle });
  assert.throws(
    () => inspectOpaque(store, { unverified }, () => {}),
    /query handle escaped/u,
  );

  // End-to-end session check: an opaque query referencing a frozen query's long list shares its charge instead of double-counting.
  const db = createDatabase();
  try {
    const plain = db.register<number, { readonly edit: number; readonly points: readonly number[] }, never>({
      name: "plain.points",
      frozen: true,
      settled: true,
      key: (n) => n,
      execute: (_context, { input }) => ({
        success: true,
        value: { edit: input, points: new Array<number>(2048).fill(input) },
      }),
    });
    const opaque = db.register<number, { readonly points: readonly number[]; readonly read: () => number }, never>({
      name: "opaque.reader",
      opaque: true,
      key: (n) => n,
      execute: (context, { input }) => {
        const base = plain(context, { input });
        assert.ok(base.success);
        const { points } = base.value;
        return { success: true, value: { points, read: () => points.length } };
      },
    });
    const got = read(db, (context) => opaque(context, { input: 3 }));
    assert.ok(got.success);
    assert.equal(got.value.read(), 2048);
    assert.equal(db.store.charges.get(got.value.points)?.references, 2);
  } finally {
    db.close();
  }
});

test("hosted shared-buffer brand checks incur zero ordinary ArrayBuffer refusals", (): void => {
  const shared = Object.setPrototypeOf(Object.assign(new SharedArrayBuffer(12), { x: 1 }), Object.prototype);
  const ordinary = Object.setPrototypeOf(Object.assign(new ArrayBuffer(10), { x: 1 }), Object.prototype);
  const getter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")!.get!;
  let refusals: number = 0;
  let sharedReads: number = 0;
  const sharedGetter = Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get!;
  Object.defineProperty(getter, "call", {
    configurable: true,
    value: (item: unknown): unknown => {
      try {
        return Reflect.apply(getter, item, []);
      } catch (error) {
        ++refusals;
        throw error;
      }
    },
  });
  Object.defineProperty(sharedGetter, "call", {
    configurable: true,
    value: (item: unknown): unknown => {
      const size: unknown = Reflect.apply(sharedGetter, item, []);
      if (item === shared) ++sharedReads;
      return size;
    },
  });
  try {
    assert.equal(collectionKind(shared, types, true), "shared");
    assert.equal(collectionKind(ordinary, types, true), "buffer");
    assert.equal(isArrayBuffer(shared, types), false);
    assert.equal(isArrayBuffer(ordinary, types), true);
    const retained: [object, number][] = [];
    inspectOpaque({ handles: new WeakSet(), kept: new Map(), brands: types }, [shared, ordinary], (item, bytes) => {
      retained.push([item, bytes]);
    });
    assert.equal(refusals, 0);
    assert.equal(sharedReads, 1);
    assert.deepEqual(retained, [[ordinary, 10], [shared, 12]]);
  } finally {
    Reflect.deleteProperty(getter, "call");
    Reflect.deleteProperty(sharedGetter, "call");
  }
});

test("avoids repeated brand throws across class instances and verified session subtrees while preserving proxy, cross-realm and handle checks", (): void => {
  const mapGetter = Object.getOwnPropertyDescriptor(Map.prototype, "size")!.get!;
  const setGetter = Object.getOwnPropertyDescriptor(Set.prototype, "size")!.get!;
  const abGetter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")!.get!;
  const sabGetter = Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get!;

  let mapThrows = 0;
  let setThrows = 0;
  let abThrows = 0;
  let sabThrows = 0;
  let mapCalls = 0;
  let setCalls = 0;
  let abCalls = 0;
  let sabCalls = 0;

  const wrap = (
    fn: () => unknown,
    onCall: () => void,
    onThrow: () => void,
  ): void => {
    Object.defineProperty(fn, "call", {
      configurable: true,
      value: (item: unknown): unknown => {
        onCall();
        try {
          return Reflect.apply(fn, item, []);
        } catch (err) {
          onThrow();
          throw err;
        }
      },
    });
  };
  const reset = (): void => {
    mapThrows = 0;
    setThrows = 0;
    abThrows = 0;
    sabThrows = 0;
    mapCalls = 0;
    setCalls = 0;
    abCalls = 0;
    sabCalls = 0;
  };
  const totalThrows = (): number => mapThrows + setThrows + abThrows + sabThrows;

  wrap(mapGetter, () => { ++mapCalls; }, () => { ++mapThrows; });
  wrap(setGetter, () => { ++setCalls; }, () => { ++setThrows; });
  wrap(abGetter, () => { ++abCalls; }, () => { ++abThrows; });
  wrap(sabGetter, () => { ++sabCalls; }, () => { ++sabThrows; });

  try {
    // 1. With host `brands: types`, both plain records and non-plain class instances (`Date`,
    //    custom classes) at N=8 and N=16 incur ZERO intrinsic slot getter calls or throws.
    class CustomNode {
      public readonly x: number;
      public constructor(x: number) {
        this.x = x;
      }
    }
    for (const count of [8, 16] as const) {
      const items = [
        ...Array.from({ length: count }, (_, i) => ({ id: `r-${i}`, x: i })),
        ...Array.from({ length: count }, (_, i) => new Date(i)),
        ...Array.from({ length: count }, (_, i) => new CustomNode(i)),
      ];
      reset();
      inspectOpaque({ handles: new WeakSet(), kept: new Map(), brands: types }, items, () => {});
      assert.equal(totalThrows(), 0, `brands=types must throw 0 times on ${count} objects/instances, got ${totalThrows()}`);
      assert.equal(abCalls + sabCalls + mapCalls + setCalls, 0);
    }

    // 2. Proxy safety: neither `collectionKind` nor `inspectOpaque` ever invokes `getPrototypeOf`
    //    (no `instanceof` and no `Object.getPrototypeOf`) under either `brands: undefined` or `brands: types`.
    for (const brands of [undefined, types] as const) {
      let protoReads = 0;
      const proxy = new Proxy({ a: 1 }, {
        getPrototypeOf(): never {
          ++protoReads;
          throw new Error("getPrototypeOf trap must not run during slot inspection");
        },
      });
      assert.equal(collectionKind(proxy, brands, true), null);
      inspectOpaque({ handles: new WeakSet(), kept: new Map(), brands }, proxy, () => {});
      assert.equal(protoReads, 0);
    }

    // 3. Within one session (no cross-store or module-level WeakMap), store-verified plain subtrees
    //    skip Set/ArrayBuffer/SharedArrayBuffer probes even without `brands`, and kept plain answers
    //    skip all slot probes in O(1); negative control proves an unverified plain object still probes
    //    all four slots and catches escaped handles.
    for (const count of [8, 16] as const) {
      const db = createDatabase();
      try {
        const plain = db.register<number, { readonly rows: readonly { readonly id: string; readonly payload: string }[] }, never>({
          name: "plain.rows",
          settled: true,
          key: (n) => n,
          execute: (_context, { input }) => ({
            success: true,
            value: {
              rows: Array.from({ length: input }, (_, i) => ({
                id: `row-${i}`,
                payload: "x".repeat(64),
              })),
            },
          }),
        });
        const opaque = db.register<number, { readonly rows: readonly { readonly id: string; readonly payload: string }[]; readonly tag: string }, never>({
          name: "opaque.rows",
          opaque: true,
          key: (n) => n,
          execute: (context, { input }) => {
            const base = plain(context, { input });
            assert.ok(base.success);
            // Reference the verified sub-object `rows` (in `store.verifiedPlain`), not the kept root.
            return { success: true, value: { rows: base.value.rows, tag: `t-${input}` } };
          },
        });
        const warmedPlain = read(db, (context) => plain(context, { input: count }));
        assert.ok(warmedPlain.success);
        reset();
        const got = read(db, (context) => opaque(context, { input: count }));
        assert.ok(got.success);
        // Only the wrapper + answer (2 unverified plain objects) probe Set/AB/SAB; the `count`
        // verified row objects in `store.verifiedPlain` skip Set/AB/SAB probes completely.
        assert.equal(setThrows, 2, `verified plain rows must skip Set probes, got setThrows=${setThrows}`);
        assert.equal(abThrows, 2, `verified plain rows must skip ArrayBuffer probes, got abThrows=${abThrows}`);
        assert.equal(sabThrows, 2, `verified plain rows must skip SharedArrayBuffer probes, got sabThrows=${sabThrows}`);
      } finally {
        db.close();
      }

      // Positive control: fresh unverified objects without `verifiedPlain` still probe all 4 slots.
      const freshNodes = Array.from({ length: count }, (_, i) => ({ id: `f-${i}`, value: i }));
      reset();
      inspectOpaque({ handles: new WeakSet(), kept: new Map() }, freshNodes, () => {});
      assert.equal(setThrows, count);
      assert.equal(abThrows, count);
      assert.equal(sabThrows, count);

      // Two opaque providers can share records within a request, but a
      // changed child still has to be inspected on the second publication.
      const session = createDatabase();
      try {
        read(session, () => {
          reset();
          const first = inspectOpaque(session.store, freshNodes, () => {});
          assert.equal(setThrows, count);
          reset();
          assert.equal(inspectOpaque(session.store, freshNodes, () => {}), first);
          assert.equal(mapCalls + setCalls + abCalls + sabCalls, 0);
          const hidden = new Map();
          const forbidden = {};
          session.store.handles.add(forbidden);
          hidden.set(0, forbidden);
          Object.setPrototypeOf(hidden, null);
          Object.defineProperty(freshNodes.at(-1)!, "nested", { value: hidden });
          assert.throws(() => inspectOpaque(session.store, freshNodes, () => {}), /escaped its request/u);
        });
        assert.equal(session.store.ordinarySlots, undefined);
      } finally {
        session.close();
      }
    }

    // 4. Cross-realm Map, Set, ArrayBuffer and SharedArrayBuffer (both with and without `brands`)
    //    still detect escaped handles and retain exact byte counts.
    for (const brands of [undefined, types] as const) {
      const handle = {};
      const handles = new WeakSet<object>([handle]);
      const foreignMap = vm.runInNewContext("new Map()") as Map<unknown, unknown>;
      foreignMap.set("k", handle);
      const foreignSet = vm.runInNewContext("new Set()") as Set<unknown>;
      foreignSet.add(handle);
      const foreignAb = vm.runInNewContext("new ArrayBuffer(32)") as ArrayBuffer;
      const foreignSab = vm.runInNewContext("new SharedArrayBuffer(48)") as SharedArrayBuffer;

      assert.throws(
        () => inspectOpaque({ handles, kept: new Map(), brands }, foreignMap, () => {}),
        /A query handle escaped its request/u,
      );
      assert.throws(
        () => inspectOpaque({ handles, kept: new Map(), brands }, foreignSet, () => {}),
        /A query handle escaped its request/u,
      );
      const retained: [object, number][] = [];
      inspectOpaque({ handles, kept: new Map(), brands }, [foreignAb, foreignSab], (item, bytes) => {
        retained.push([item, bytes]);
      });
      assert.deepEqual(retained.map(([, b]) => b).sort((a, b) => a - b), [32, 48]);
      assert.equal(collectionKind(foreignAb, brands, true), "buffer");
      assert.equal(collectionKind(foreignSab, brands, true), "shared");
      assert.equal(isArrayBuffer(foreignAb, brands), true);
      assert.equal(isArrayBuffer(foreignSab, brands), false);
    }
  } finally {
    Reflect.deleteProperty(mapGetter, "call");
    Reflect.deleteProperty(setGetter, "call");
    Reflect.deleteProperty(abGetter, "call");
    Reflect.deleteProperty(sabGetter, "call");
  }
});

test("reuses kept opaque value owners across chained borrowable records without re-walking and clears on eviction and close", (): void => {
  const origEntries = Map.prototype.entries;
  let mapTraversals: number = 0;
  const trackedMaps = new WeakSet<object>();
  Map.prototype.entries = function (this: Map<unknown, unknown>) {
    if (trackedMaps.has(this)) ++mapTraversals;
    return origEntries.call(this);
  };
  try {
    for (const parentCount of [4, 8] as const) {
      mapTraversals = 0;
      const db = createDatabase();
      try {
        const child = db.register<
          string,
          { readonly table: Map<string, number>; readonly bytes: Uint8Array },
          never
        >({
          name: "test.opaqueChild",
          opaque: true,
          borrowable: true,
            settled: true,
          execute: () => {
            const table = new Map<string, number>([
              ["a", 1],
              ["b", 2],
            ]);
            trackedMaps.add(table);
            return {
              success: true,
              value: { table, bytes: new Uint8Array(4096) },
            };
          },
        });
        const parent = db.register<
          number,
          { readonly shared: unknown; readonly tag: number },
          never
        >({
          name: "test.opaqueParent",
          opaque: true,
          borrowable: true,
            settled: true,
          execute: (context, { input }) => {
            const inner = child(context, { input: "same" });
            return {
              success: true,
              value: { shared: inner.value, tag: input },
            };
          },
        });

        const sharedRef = read(db, (context) => {
          const first = child(context, { input: "same" });
          assert.ok(first.success);
          return first.value;
        });
        assert.ok(db.store.opaqueKept.has(sharedRef));
        const bytesAfterChild: number = db.store.bytes;
        assert.equal(mapTraversals, 1);

        for (let i: number = 0; i < parentCount; ++i) {
          const res = read(db, (context) => parent(context, { input: i }));
          assert.ok(res.success);
        }
        // Chained borrowable parents hit `store.opaqueKept` in O(1) with ZERO re-walks of `sharedRef`,
        // and `sharedRef`'s 4096-byte buffer is charged ONCE across child + all N / 2N parents.
        assert.equal(mapTraversals, 1);
        assert.ok(
          db.store.bytes - bytesAfterChild < 4096,
          `expected shared payload charged once, delta=${db.store.bytes - bytesAfterChild}`,
        );
        // Each settled result holds its value and its wrapper separately.
        assert.equal(db.store.opaqueKept.size, 2 * (parentCount + 1));
      } finally {
        db.close();
      }
      assert.equal(db.store.opaqueKept.size, 0);
      assert.equal(db.store.bytes, 0);
    }

    // Zero-capacity eviction clears `store.opaqueKept` immediately at request end.
    const zeroDb = createDatabase({ capacity: 0 });
    try {
      const q = zeroDb.register<string, { readonly bytes: Uint8Array }, never>({
        name: "test.opaqueEvict",
        opaque: true,
        borrowable: true,
        settled: true,
        execute: () => ({ success: true, value: { bytes: new Uint8Array(256) } }),
      });
      const res = read(zeroDb, (context) => q(context, { input: "x" }));
      assert.ok(res.success);
      assert.equal(zeroDb.store.opaqueKept.size, 0);
      assert.equal(zeroDb.store.bytes, 0);
    } finally {
      zeroDb.close();
    }
  } finally {
    Map.prototype.entries = origEntries;
  }
});

test("trusted engine subtrees skip reflective descriptor scans while preserving exact byte counts and handle escape guards", (): void => {
  const handles: WeakSet<object> = new WeakSet();
  const payload: Float64Array = new Float64Array(64);
  const sub = {
    rows: Array.from({ length: 16 }, (_, i) => ({ index: i, label: `r${i}` })),
    lookup: new Map<string, number>([["a", 1], ["b", 2]]),
    tags: new Set<string>(["x", "y"]),
    curves: payload,
  };
  const root = { plan: sub };
  const origOwnKeys = Reflect.ownKeys;
  const origDescribe = Object.getOwnPropertyDescriptor;

  function run(trusted: boolean): { readonly bytes: number; readonly ownKeys: number; readonly descriptors: number; readonly retained: Map<object, number> } {
    let ownKeys: number = 0;
    let descriptors: number = 0;
    const retained: Map<object, number> = new Map();
    const store = {
      handles,
      kept: new Map(),
      ...(trusted ? { trustedPlain: new WeakSet<object>([sub]) } : {}),
    };
    Reflect.ownKeys = (target: object) => {
      ++ownKeys;
      return origOwnKeys(target);
    };
    Object.getOwnPropertyDescriptor = (target: object, key: PropertyKey) => {
      ++descriptors;
      return origDescribe(target, key);
    };
    try {
      const bytes: number = inspectOpaque(store, root, (item, size) => retained.set(item, size));
      return { bytes, ownKeys, descriptors, retained };
    } finally {
      Reflect.ownKeys = origOwnKeys;
      Object.getOwnPropertyDescriptor = origDescribe;
    }
  }

  const control = run(false);
  const optimized = run(true);
  // Exact byte accounting and buffer retention agreement between untrusted and trusted paths.
  assert.equal(optimized.bytes, control.bytes);
  assert.deepEqual([...optimized.retained.entries()], [...control.retained.entries()]);
  assert.equal(optimized.retained.get(payload.buffer), payload.byteLength);
  // Only the outer untrusted wrapper `root` uses reflective scans (1 ownKeys + 1 descriptor).
  assert.equal(optimized.ownKeys, 1);
  assert.equal(optimized.descriptors, 1);
  assert.ok(control.ownKeys > 20 && control.descriptors > 40);

  // Escaped query handles inside trusted subtrees are still caught and rejected immediately.
  const leaked = {};
  handles.add(leaked);
  const withHandle = { plan: { nested: [leaked] } };
  assert.throws(
    () => inspectOpaque(
      { handles, kept: new Map(), trustedPlain: new WeakSet<object>([withHandle.plan]) },
      withHandle,
      () => {},
    ),
    /query handle escaped/u,
  );
});

test("request-scoped activeEncodedParts reuses large immutable projected digests and clears at request end", (): void => {
  const db = createDatabase();
  const origKeys = Object.keys;
  try {
    const bigPart = {
      ...box(1).parts[0]!,
      id: "large-part",
      extra: Array.from({ length: 128 }, (_, i) => ({ x: i, y: i * 2, z: i * 3 })),
    };
    const model = { ...box(1), parts: [bigPart] };
    assert.ok(db.submit("", [model]).success);

    let keyScans: number = 0;
    const child = db.register<object, number, never>({
      name: "test.encodedPartChild",
      execute: () => ({ success: true, value: 1 }),
    });
    const parent = db.register<object, number, never>({
      name: "test.encodedPartParent",
      execute(context, { input }) {
        const part = (input as { readonly part: object }).part;
        const inner = child(context, { input: part });
        assert.ok(inner.success);
        return { success: true, value: inner.value + 1 };
      },
    });
    const answer = read(db, (context) => {
      const part = context.member("model", "box")!.child("parts")!.child(0)!.value as object;
      Object.keys = (target: object) => {
        if (target === part) ++keyScans;
        return origKeys(target);
      };
      try {
        return parent(context, { input: { part, tag: "outer" } });
      } finally {
        Object.keys = origKeys;
      }
    });
    assert.ok(answer.success && answer.value === 2);
    // Parent encoded `part` once; child reused its cached digest in O(1) without re-encoding `part`.
    assert.equal(keyScans, 1);
    // Request-scoped table is discarded at request end with zero retained bytes.
    assert.equal(db.store.activeEncodedParts, undefined);
    // Version matches a cold fresh database identically.
    const childRec = [...db.store.records.values()].find((r) => r.query.name === "test.encodedPartChild")!;
    const freshDb = createDatabase();
    try {
      assert.ok(freshDb.submit("", [model]).success);
      const freshChild = freshDb.register<object, number, never>({
        name: "test.encodedPartChild",
        execute: () => ({ success: true, value: 1 }),
      });
      read(freshDb, (context) => {
        const part = context.member("model", "box")!.child("parts")!.child(0)!.value as object;
        return freshChild(context, { input: part });
      });
      const freshRec = [...freshDb.store.records.values()].find((r) => r.query.name === "test.encodedPartChild")!;
      assert.equal(childRec.version, freshRec.version);
    } finally {
      freshDb.close();
    }
  } finally {
    Object.keys = origKeys;
    db.close();
  }
});
