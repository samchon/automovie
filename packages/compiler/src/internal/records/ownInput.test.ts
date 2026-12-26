import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDatabase } from "./createDatabase";
import type { IQuery } from "./IQuery";
import { ownInput } from "./ownInput";
import { readInput } from "./readInput";

describe("ownInput single-pass plain ownership and defensive exotic guards", (): void => {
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

  test("preserves exact byte accounting, binary slice ownership, canonical NaNs, and mutation isolation", (): void => {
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

      // Binary views own only their visible slice bytes, isolate caller mutations, and canonicalize NaNs.
      const backing64 = new Float64Array(4);
      backing64[0] = 10;
      backing64[1] = 20;
      new DataView(backing64.buffer).setBigUint64(16, 0x7ff8000000000005n, true);
      backing64[3] = 40;
      const slice64 = backing64.subarray(1, 3);

      const backing32 = new Float32Array(3);
      new DataView(backing32.buffer).setUint32(4, 0x7fc00009, true);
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

      // Float64/Float32 NaN payloads canonicalized identically to PLAIN_BUFFERS.
      assert.equal(
        new DataView(copied.f64.buffer).getBigUint64(8, true),
        0x7ff8000000000000n,
      );
      assert.equal(
        new DataView(copied.f32.buffer).getUint32(0, true),
        0x7fc00000,
      );

      // Mutate every caller buffer/container and confirm full isolation.
      backing64[1] = -999;
      backingInt[1] = -888;
      new Uint8Array(rawBuf)[1] = 255;
      inputMap.set("a", 999);
      inputObj.nested.n = 777;

      assert.equal(copied.f64[0], 20);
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
});
