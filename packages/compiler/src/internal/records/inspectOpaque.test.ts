import type { IAutoMovieSequence } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { read } from "../test/read";
import { createDatabase } from "./createDatabase";
import { collectionKind } from "./inputs/collectionKind";
import { isArrayBuffer } from "./inputs/isArrayBuffer";
import { matchesRoot } from "./inputs/matchesRoot";
import { inspectOpaque } from "./inspectOpaque";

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

test("session-allocated plainRecord skips own slot refusals without weakening child, handle, prototype or session checks (#7886)", (): void => {
  const countRefusals = (work: () => void): { readonly ordinary: number; readonly shared: number } => {
    let ordinary: number = 0;
    let shared: number = 0;
    const getters = [
      Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")!.get!,
      Object.getOwnPropertyDescriptor(Map.prototype, "size")!.get!,
      Object.getOwnPropertyDescriptor(Set.prototype, "size")!.get!,
    ];
    const sharedGetter = Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get!;
    for (const getter of [...getters, sharedGetter]) {
      Object.defineProperty(getter, "call", {
        configurable: true,
        value: (item: unknown): unknown => {
          try {
            return Reflect.apply(getter, item, []);
          } catch (error) {
            if (getter === sharedGetter) ++shared;
            else ++ordinary;
            throw error;
          }
        },
      });
    }
    try {
      work();
    } finally {
      for (const getter of [...getters, sharedGetter]) Reflect.deleteProperty(getter, "call");
    }
    return { ordinary, shared };
  };

  const dbA = createDatabase();
  const dbB = createDatabase();
  try {
    const buildDecl = (db: ReturnType<typeof createDatabase>): IAutoMovieSequence =>
      db.plainRecord({
        type: "sequence" as const,
        id: "p",
        name: "p",
        rate: db.plainRecord({ numerator: 24, denominator: 1 }),
        entries: [],
        rows: Array.from({ length: 12 }, (_, id) =>
          db.plainRecord({ id, at: [id, db.plainRecord({ x: id })] }),
        ),
      });

    // 1. Unhosted submit + matchesRoot on session-allocated plain records incurs zero slot refusals.
    const stageCounts = countRefusals(() => {
      assert.ok(dbA.submit("", [buildDecl(dbA)]).success);
      const root = [...dbA.snapshot("")!.roots.values()][0]!;
      assert.equal(matchesRoot(root, buildDecl(dbA), undefined, new WeakMap(), dbA.store.provenPlain), true);
    });
    assert.deepEqual(stageCounts, { ordinary: 0, shared: 0 });

    // 2. Unhosted opaque query returning session-allocated envelope, wrapper and rows incurs zero refusals.
    const ask = dbA.register<string, object, never>({
      name: "proven.opaque",
      opaque: true,
      execute: () => dbA.plainRecord({
        success: true as const,
        value: dbA.plainRecord({
          rows: Array.from({ length: 12 }, (_, id) =>
            dbA.plainRecord({ id, at: [id, dbA.plainRecord({ x: id })] }),
          ),
        }),
      }),
    });
    const opaqueCounts = countRefusals(() => {
      assert.ok(read(dbA, (c) => ask(c, { input: "ok" })).success);
    });
    assert.deepEqual(opaqueCounts, { ordinary: 0, shared: 0 });

    // 3. Adversarial controls: disguised Set/Map/ArrayBuffer/SharedArrayBuffer child inside a proven record is still caught.
    const disguisedSet = Object.setPrototypeOf(Object.assign(new Set([1]), { x: 1 }), Object.prototype);
    const disguisedShared = Object.setPrototypeOf(Object.assign(new SharedArrayBuffer(8), { x: 1 }), Object.prototype);
    const disguisedBuf = Object.setPrototypeOf(Object.assign(new ArrayBuffer(16), { x: 1 }), Object.prototype);
    assert.equal(
      dbA.submit("", [dbA.plainRecord({ ...buildDecl(dbA), bad: disguisedSet })]).success,
      false,
    );
    assert.equal(
      dbA.submit("", [dbA.plainRecord({ ...buildDecl(dbA), bad: disguisedShared })]).success,
      false,
    );
    const retained: [object, number][] = [];
    inspectOpaque(
      dbA.store,
      dbA.plainRecord({ buf: disguisedBuf, shared: disguisedShared }),
      (owner, size) => retained.push([owner, size]),
    );
    assert.deepEqual(retained, [[disguisedShared, 8], [disguisedBuf, 16]]);

    // 4. Escaped query handle inside a proven record still throws.
    const handle = {};
    dbA.store.handles.add(handle);
    assert.throws(
      () => inspectOpaque(dbA.store, dbA.plainRecord({ leaked: handle }), () => {}),
      /query handle escaped/u,
    );

    // 5. Mutated prototype on a proven record is still rejected on admission.
    const mutated = dbA.plainRecord({ ...buildDecl(dbA) });
    Object.setPrototypeOf(mutated, Date.prototype);
    assert.equal(dbA.submit("", [mutated]).success, false);

    // 6. Cross-session isolation: dbA's proven records are NOT trusted by dbB (refusals > 0 in dbB).
    const foreignCounts = countRefusals(() => {
      assert.ok(dbB.submit("", [buildDecl(dbA)]).success);
    });
    assert.ok(foreignCounts.ordinary > 0);
  } finally {
    dbA.close();
    dbB.close();
  }
});
