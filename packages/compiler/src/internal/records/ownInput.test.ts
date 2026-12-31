import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DECLARATION_KINDS } from "../test/DECLARATION_KINDS";
import { box } from "../test/box";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import { createDatabase } from "./createDatabase";
import type { IQuery } from "./IQuery";
import { snapshotRoot } from "./inputs/snapshotRoot";
import { measureValue } from "./measureValue";
import { ownInput } from "./ownInput";
import { readInput } from "./readInput";

describe("ownInput single-pass plain ownership and defensive exotic guards", (): void => {
  test.each([8, 16])("charges a kept answer by its root and never lists its buffers across %i aliases", (size) => {
    const db = createDatabase();
    try {
      const query = db.register<boolean, (number | Float64Array)[], never>({
        name: "test.keptCurves",
        execute: (_context, { input }) => ({
          success: true,
          value: Array.from({ length: size }, (_, i) => input ? Float64Array.of(i) : i),
        }),
      });
      for (const binary of [false, true]) read(db, (context) => {
        const published = query(context, { input: binary }).value;
        const curves = [...db.store.records.values()].find((record) =>
          record.query.name === "test.keptCurves" && record.key.input === binary)?.answer?.value;
        assert.ok(Array.isArray(curves) && published);
        assert.notEqual(curves, published);
        assert.deepEqual(curves, published);
        const table = db.store.kept.get(curves)?.owners;
        assert.ok(table);
        assert.equal(table.size, binary ? size + 1 : 1);
        const iterate = table[Symbol.iterator];
        let visits = 0;
        Object.defineProperty(table, Symbol.iterator, {
          configurable: true,
          value() {
            ++visits;
            return iterate.call(table);
          },
        });
        try {
          const aliases = Array.from({ length: size }, () => curves);
          const input = ownInput(db.store, aliases);
          const spine = new Set<object>();
          const answer = measureValue(db.store, aliases, { spine, findings: aliases.slice() });
          assert.equal(visits, 0);
          assert.ok(answer.findings);
          for (const charge of [input, answer, answer.findings]) {
            assert.equal(charge.bytes, 8 * (size + 1));
            assert.deepEqual([...charge.owners], [[curves, table.get(curves)]]);
          }
          // The root leads to what it holds. The iterator above counts each listing of it.
          const children = [...table.keys()].filter((owner) => owner !== curves);
          assert.equal(children.length, binary ? size : 0);
          assert.ok(children.every((owner) => db.store.charges.get(owner)?.references === 1));
          assert.equal([...table].length, table.size);
          assert.equal(visits, 1);
          assert.equal(spine.has(curves), binary);
          for (const list of [input.key.input, answer.value, answer.findings.value]) {
            assert.ok(Array.isArray(list) && list.every((entry) => entry === curves));
            if (list !== input.key.input) assert.equal(spine.has(list), binary);
          }
        } finally {
          Reflect.deleteProperty(table, Symbol.iterator);
        }
      });
    } finally {
      db.close();
    }
  });

  test.each([8, 16])("owns %i projected parts without describing frozen slots again", (size) => {
    const db = createDatabase();
    const describeSlot = Object.getOwnPropertyDescriptor;
    try {
      const parts: ReturnType<typeof box>["parts"] = Array.from({ length: size }, (_, i) => ({
        ...box(i + 1).parts[0]!, id: String(i),
      }));
      const query = db.register<{ parts: readonly { readonly id: string }[]; offset: number }, number, never>({
        name: "test.projectedParts",
        execute(_context, { input }) {
          assert.deepEqual(input.parts, parts);
          return { success: true, value: input.parts.length + input.offset };
        },
      });
      assert.ok(db.submit("", [{ ...box(), parts }]).success);
      let descriptors = 0;
      let offsets = 0;
      read(db, (context) => {
        const rows = context.member("model", "box")?.field("parts")?.value;
        assert.ok(rows);
        const projected = new Set<object>([rows]);
        for (const row of rows) {
          projected.add(row);
          assert.ok(row.shape);
          projected.add(row.shape);
        }
        Object.getOwnPropertyDescriptor = (item: object, key: PropertyKey) => {
          if (projected.has(item)) ++descriptors;
          return describeSlot(item, key);
        };
        const answer = query(context, {
          input: { parts: rows, get offset() { ++offsets; return 1; } },
        });
        const selected = query(context, { input: { parts: rows.slice(), offset: 2 } });
        Object.getOwnPropertyDescriptor = describeSlot;
        assert.deepEqual(answer, { success: true, value: size + 1 });
        assert.deepEqual(selected, { success: true, value: size + 2 });
        const record = [...db.store.records.values()].find((item) => item.query.name === "test.projectedParts")!;
        for (const item of projected) assert.ok(record.inputObjects?.has(item));
        assert.equal((record.key.input as { parts: unknown }).parts, rows);
        const measured = measureValue(db.store, { parts: rows, offset: 1 });
        assert.equal(record.owners.input.get(record.key), measured.bytes);
      });
      assert.ok(offsets >= 2);
      assert.equal(descriptors, 0);
    } finally {
      Object.getOwnPropertyDescriptor = describeSlot;
      db.close();
    }
  });

  test.each([8, 16])("owns inherited names and literal __proto__ across %i copied prefixes", (n) => {
    const db = createDatabase();
    const name = "testCompilerField";
    let writes = 0;
    let reads = 0;
    const rows = Array.from({ length: n }, (_, i) => Object.freeze({
      [name]: i,
      ["__proto__"]: Object.freeze({ index: i }),
      get tail() { ++reads; return i + 1; },
    }));
    assert.equal(Object.hasOwn(Object.prototype, name), false);
    Object.defineProperty(Object.prototype, name, { configurable: true, set() { ++writes; } });
    try {
      const owned = ownInput(db.store, rows).key.input;
      const measured = measureValue(db.store, rows, { snapshot: true }).value;
      const declared = snapshotRoot(DECLARATION_KINDS, new Map(), { ...sequence("s"), rows } as ReturnType<typeof sequence>, [], []);
      const copies = [owned, measured, declared.node.data.rows];
      assert.deepEqual([writes, reads], [0, 3 * n]);
      for (const copy of copies) {
        assert.ok(Array.isArray(copy));
        assert.equal(copy.length, n);
        for (const [i, row] of copy.entries()) {
          assert.equal(Object.getPrototypeOf(row), Object.prototype);
          // A declaration orders its fields canonically. Other copies keep insertion order.
          assert.deepEqual(Object.keys(row), copy === declared.node.data.rows
            ? ["__proto__", "tail", name] : [name, "__proto__", "tail"]);
          assert.equal(row[name], i);
          assert.deepEqual(row["__proto__"], { index: i });
          assert.equal(row.tail, i + 1);
        }
      }
      assert.equal(reads, 3 * n);
    } finally {
      Reflect.deleteProperty(Object.prototype, name);
      db.close();
    }
  });

  test("traverses each mutable plain node once without allocating bulk descriptor maps or entries", (): void => {
    const db = createDatabase();
    const origGetOwnPropertyDescriptors = Object.getOwnPropertyDescriptors;
    const origEntries = Object.entries;
    let descriptorMapCalls: number = 0;
    let entriesCalls: number = 0;
    Object.getOwnPropertyDescriptors = ((target: object) => {
      ++descriptorMapCalls;
      return origGetOwnPropertyDescriptors(target);
    }) as typeof Object.getOwnPropertyDescriptors;
    Object.entries = ((target: object) => {
      ++entriesCalls;
      return origEntries(target);
    }) as typeof Object.entries;

    try {
      const counts = { rootOwnKeys: 0, rootGet: 0, childOwnKeys: 0, childGet: 0 };
      const child = new Proxy({ x: 1, y: 2, z: 3 }, {
        ownKeys(target) {
          ++counts.childOwnKeys;
          return Reflect.ownKeys(target);
        },
        get(target, prop, receiver) {
          ++counts.childGet;
          return Reflect.get(target, prop, receiver);
        },
      });
      const root = new Proxy(
        {
          vec: child,
          list: [10, 20, 30],
          frozen: Object.freeze({ tag: "keep", pair: Object.freeze([4, 5]) }),
          buf: Float64Array.of(1.5, 2.5),
          map: new Map([["b", 2], ["a", 1]]),
        },
        {
          ownKeys(target) {
            ++counts.rootOwnKeys;
            return Reflect.ownKeys(target);
          },
          get(target, prop, receiver) {
            ++counts.rootGet;
            return Reflect.get(target, prop, receiver);
          },
        },
      );

      const owned = ownInput(db.store, root);
      assert.equal(descriptorMapCalls, 0);
      assert.equal(entriesCalls, 0);
      assert.equal(counts.rootOwnKeys, 1);
      assert.equal(counts.childOwnKeys, 1);
      // Data properties are read directly from their descriptors without redundant [[Get]].
      assert.equal(counts.rootGet, 0);
      assert.equal(counts.childGet, 0);
      assert.equal(owned.sawAccessor, undefined);

      const copy = owned.key.input as {
        vec: { x: number; y: number; z: number };
        list: number[];
        frozen: { tag: string; pair: readonly number[] };
        buf: Float64Array;
        map: Map<string, number>;
      };
      assert.notEqual(copy, root);
      assert.notEqual(copy.vec, child);
      assert.deepEqual(copy.vec, { x: 1, y: 2, z: 3 });
      assert.deepEqual(copy.list, [10, 20, 30]);
      assert.equal(copy.frozen, root.frozen);
      assert.equal(copy.frozen.pair, root.frozen.pair);
      assert.deepEqual([...copy.map.entries()], [["a", 1], ["b", 2]]);
      assert.deepEqual([...copy.buf], [1.5, 2.5]);
      assert.notEqual(copy.buf.buffer, root.buf.buffer);
    } finally {
      Object.getOwnPropertyDescriptors = origGetOwnPropertyDescriptors;
      Object.entries = origEntries;
      db.close();
    }
  });

  test("preserves exact byte accounting, binary slice ownership, and mutation isolation", (): void => {
    const db = createDatabase();
    try {
      // Primitives, sparse array holes, strings and bigints.
      // eslint-disable-next-line no-sparse-arrays
      const sparse = [1, , 3] as unknown[];
      const ownedSparse = ownInput(db.store, sparse);
      assert.equal(ownedSparse.bytes, 24);
      const copiedSparse = ownedSparse.key.input as unknown[];
      assert.equal(copiedSparse.length, 3);
      assert.equal(Object.hasOwn(copiedSparse, 0), true);
      assert.equal(Object.hasOwn(copiedSparse, 1), false);
      assert.equal(Object.hasOwn(copiedSparse, 2), true);

      const ownedText = ownInput(db.store, { s: "abc", big: 12345n });
      // object (8) + "abc" (8 + 6) + 12345n (8 + 10) = 40
      assert.equal(ownedText.bytes, 40);

      // Binary views own only their visible slice bytes, with each sign of zero, and isolate caller mutations.
      const backing64 = Float64Array.of(10, 20, -0, 40);
      const slice64 = backing64.subarray(1, 3);

      const backing32 = Float32Array.of(1, -0, 2);
      const slice32 = backing32.subarray(1, 2);

      const backingInt = new Int32Array([7, 8, 9, 10]);
      const sliceInt = backingInt.subarray(1, 3);
      const rawBuf = new Uint8Array([1, 2, 3, 4]).buffer;
      const sliceDv = new DataView(rawBuf, 1, 2);
      const inputMap = new Map<string, number>([["z", 9], ["a", 1]]);
      const inputObj = {
        f64: slice64,
        f32: slice32,
        i32: sliceInt,
        dv: sliceDv,
        raw: rawBuf,
        map: inputMap,
        nested: { n: 5 },
      };

      const owned = ownInput(db.store, inputObj);
      const copied = owned.key.input as typeof inputObj;

      // Owner map charges only the visible copied buffer sizes.
      assert.equal(owned.owners.get(copied.f64.buffer), 16);
      assert.equal(owned.owners.get(copied.f32.buffer), 4);
      assert.equal(owned.owners.get(copied.i32.buffer), 8);
      assert.equal(owned.owners.get(copied.dv.buffer), 2);
      assert.equal(owned.owners.get(copied.raw), 4);

      // Mutate every caller buffer/container and confirm full isolation.
      backing64[1] = -999;
      backing64[2] = 1;
      backing32[1] = 1;
      backingInt[1] = -888;
      new Uint8Array(rawBuf)[1] = 255;
      inputMap.set("a", 999);
      inputObj.nested.n = 777;

      assert.deepEqual([...copied.f64], [20, -0]);
      assert.deepEqual([...copied.f32], [-0]);
      assert.deepEqual([...copied.i32], [8, 9]);
      assert.equal(copied.dv.getUint8(0), 2);
      assert.equal(copied.dv.getUint8(1), 3);
      assert.deepEqual([...new Uint8Array(copied.raw)], [1, 2, 3, 4]);
      assert.deepEqual([...copied.map.entries()], [["a", 1], ["z", 9]]);
      assert.equal(copied.nested.n, 5);

      // Detached buffers are still rejected.
      const detached = new ArrayBuffer(8);
      structuredClone(detached, { transfer: [detached] });
      assert.throws(() => ownInput(db.store, detached), TypeError);
      const detachedView = new Float64Array(new ArrayBuffer(8));
      structuredClone(detachedView.buffer, { transfer: [detachedView.buffer] });
      assert.throws(() => ownInput(db.store, detachedView), TypeError);
    } finally {
      db.close();
    }
  });

  test("copies and charges once what several places name", (): void => {
    const db = createDatabase();
    try {
      const mesh = { points: Array.from({ length: 100 }, (_, i) => i), corners: Uint32Array.of(1, 2, 3) };
      const { key: { input }, bytes, owners } = ownInput(db.store, { cells: [mesh, mesh], scene: mesh });
      const { cells, scene } = input as { readonly cells: readonly (typeof mesh)[]; readonly scene: typeof mesh };
      assert.ok(cells[0] === scene && cells[1] === scene && scene !== mesh);
      assert.deepEqual(scene, mesh);
      // Its two parts and a hundred numbers, below five references to records and lists.
      assert.equal(bytes, 8 * 102 + 8 * 5);
      assert.deepEqual([...owners.values()], [12]);
    } finally {
      db.close();
    }
  });

  test("reuses normalized frozen subtrees while normalizing exotic frozen containers and rejecting unstable getters", (): void => {
    const db = createDatabase();
    try {
      // 1. Normalized frozen plain object & array reuse by ===.
      const frozenLeaf = Object.freeze({ k: "v", nums: Object.freeze([1, 2]) });
      assert.equal(ownInput(db.store, frozenLeaf).key.input, frozenLeaf);

      // 2. Frozen object with symbol key, hidden key, or own __proto__ is copied and normalized.
      const sym = Symbol("hidden");
      const withSym: Record<PropertyKey, unknown> = { a: 1, [sym]: 2 };
      Object.freeze(withSym);
      const ownedSym = ownInput(db.store, withSym);
      assert.notEqual(ownedSym.key.input, withSym);
      assert.equal(Object.getOwnPropertySymbols(ownedSym.key.input as object).length, 0);
      assert.deepEqual(ownedSym.key.input, { a: 1 });

      const withHidden: Record<string, unknown> = { a: 1 };
      Object.defineProperty(withHidden, "secret", { value: 99, enumerable: false });
      Object.defineProperty(withHidden, "__proto__", { value: { ok: true }, enumerable: true });
      Object.freeze(withHidden);
      const ownedHidden = ownInput(db.store, withHidden);
      const copiedHidden = ownedHidden.key.input as Record<string, unknown>;
      assert.notEqual(copiedHidden, withHidden);
      assert.equal("secret" in copiedHidden, false);
      assert.equal(Object.getPrototypeOf(copiedHidden), Object.prototype);
      assert.deepEqual(
        Object.getOwnPropertyDescriptor(copiedHidden, "__proto__")?.value,
        { ok: true },
      );

      // 3. Frozen array with extra property, non-enumerable element, symbol, or subclass is copied cleanly.
      const extraArr = Object.assign([1, 2], { extra: 9 });
      Object.freeze(extraArr);
      const ownedExtraArr = ownInput(db.store, extraArr);
      assert.notEqual(ownedExtraArr.key.input, extraArr);
      assert.deepEqual(ownedExtraArr.key.input, [1, 2]);
      assert.equal("extra" in (ownedExtraArr.key.input as object), false);

      const nonEnumArr: unknown[] = [1];
      Object.defineProperty(nonEnumArr, 1, { value: 2, enumerable: false, configurable: false });
      Object.freeze(nonEnumArr);
      const ownedNonEnumArr = ownInput(db.store, nonEnumArr);
      assert.notEqual(ownedNonEnumArr.key.input, nonEnumArr);
      assert.deepEqual(ownedNonEnumArr.key.input, [1, 2]);
      assert.equal(Object.getOwnPropertyDescriptor(ownedNonEnumArr.key.input, 1)?.enumerable, true);

      class SubArray extends Array<number> {}
      const sub = new SubArray(1, 2);
      Object.freeze(sub);
      const ownedSub = ownInput(db.store, sub);
      assert.notEqual(ownedSub.key.input, sub);
      assert.equal(Object.getPrototypeOf(ownedSub.key.input), Array.prototype);
      assert.deepEqual(ownedSub.key.input, [1, 2]);

      // 4. Unstable getters on mutable objects, frozen objects, and arrays are detected and refused by readInput.
      const dummyQuery: IQuery = {
        name: "test.getter",
        definition: {},
        opaque: false,
        frozen: false,
        settled: false,
        shareable: false,
        execute: () => ({ success: true, value: 0 }),
      };

      let mutableTicks: number = 0;
      const unstableMutable = {
        get n(): number {
          return ++mutableTicks;
        },
      };
      const askedMutable = readInput(db.store, dummyQuery, { input: unstableMutable });
      assert.throws(() => askedMutable.own(), /Unstable getter/);

      let frozenTicks: number = 0;
      const unstableFrozen = Object.freeze({
        get n(): number {
          return ++frozenTicks;
        },
      });
      const askedFrozen = readInput(db.store, dummyQuery, { input: unstableFrozen });
      assert.throws(() => askedFrozen.own(), /Unstable getter/);

      let arrayTicks: number = 0;
      const unstableArr: number[] = [];
      Object.defineProperty(unstableArr, 0, {
        enumerable: true,
        get(): number {
          return ++arrayTicks;
        },
      });
      const askedArr = readInput(db.store, dummyQuery, { input: unstableArr });
      assert.throws(() => askedArr.own(), /Unstable getter/);

      // Stable getter is accepted, snapshotted as a plain data property, and isolated from later external changes.
      let stableValue: number = 42;
      const stableObj = {
        get n(): number {
          return stableValue;
        },
      };
      const askedStable = readInput(db.store, dummyQuery, { input: stableObj });
      const ownedStable = askedStable.own();
      assert.equal(ownedStable.sawAccessor, true);
      stableValue = 999;
      assert.equal((ownedStable.key.input as { n: number }).n, 42);
      assert.equal("value" in Object.getOwnPropertyDescriptor(ownedStable.key.input, "n")!, true);
    } finally {
      db.close();
    }
  });

  test("shares one frozen empty array for unfrozen empty arrays without retaining per-item copies", (): void => {
    const db = createDatabase();
    try {
      const count: number = 512;
      const source: number[][] = Array.from({ length: count }, () => []);
      const owned = ownInput(db.store, source);
      const copied = owned.key.input as readonly (readonly number[])[];

      assert.equal(copied.length, count);
      // Every empty array shares one frozen instance instead of allocating 512 empty arrays.
      assert.equal(new Set(copied).size, 1);
      assert.ok(Object.isFrozen(copied[0]));
      assert.equal(Object.getPrototypeOf(copied[0]), Array.prototype);
      assert.deepEqual(copied[0], []);
      // Retained non-kept input object tracking holds outer array + 1 shared empty array, not 513.
      assert.ok(owned.objects.size <= 2, `expected <= 2 tracked objects, got ${owned.objects.size}`);
      // Byte accounting stays exact: outer array (8) + 512 empty array references (512 * 8).
      assert.equal(owned.bytes, 8 + count * 8);

      // Caller mutations to any source empty array stay completely isolated.
      source[0]!.push(99);
      source[count - 1]!.push(123);
      assert.equal(copied[0]!.length, 0);
      assert.equal(copied[count - 1]!.length, 0);

      // Exotic frozen empty arrays (subclass or extra property) still normalize cleanly.
      class EmptySub extends Array<number> {}
      const frozenSub = Object.freeze(new EmptySub());
      const ownedSub = ownInput(db.store, frozenSub);
      assert.equal(Object.getPrototypeOf(ownedSub.key.input), Array.prototype);
      assert.deepEqual(ownedSub.key.input, []);

      const frozenExtra = Object.freeze(Object.assign([], { extra: 1 }));
      const ownedExtra = ownInput(db.store, frozenExtra);
      assert.equal("extra" in (ownedExtra.key.input as object), false);
      assert.deepEqual(ownedExtra.key.input, []);
    } finally {
      db.close();
    }
  });
});
