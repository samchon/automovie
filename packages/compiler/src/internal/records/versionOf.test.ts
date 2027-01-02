import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDatabase } from "./createDatabase";
import { digestBytes } from "./digestBytes";
import { localVersionOf } from "./localVersionOf";
import { versionOf } from "./versionOf";

describe("versionOf", (): void => {
  test("encodes primitives deterministically and distinguishes -0, +0, NaN, and Infinity", (): void => {
    assert.equal(versionOf(null), "null");
    assert.equal(versionOf(undefined), "undefined");
    assert.equal(versionOf(true), "boolean:true");
    assert.equal(versionOf(false), "boolean:false");
    assert.equal(versionOf(0), "number:0");
    assert.equal(versionOf(-0), "number:-0");
    assert.equal(versionOf(NaN), "number:NaN");
    assert.equal(versionOf(Infinity), "number:Infinity");
    assert.equal(versionOf(-Infinity), "number:-Infinity");
    assert.equal(versionOf("hello"), "string:hello");
    assert.equal(versionOf(42n), "bigint:42");
  });

  test("reuses kept-answer version in O(1) and caches activeEncodedParts for immutable/projected subtrees during active requests", (): void => {
    const db = createDatabase();
    try {
      const { store } = db;
      // 1. Kept answer resolves directly from store.kept without walking properties.
      let keptReads: number = 0;
      const keptObj = new Proxy({ a: 1 }, {
        ownKeys(target) {
          ++keptReads;
          return Reflect.ownKeys(target);
        },
      });
      store.kept.set(keptObj, {
        id: 1,
        digest: "sha256:kept-version",
        bytes: undefined,
        named: [],
        version: "content:sha256:kept-version",
        contentDigest: "sha256:kept-version",
        encodedSize: 8,
        owners: new Map([[keptObj, 8]]),
      });
      assert.equal(versionOf(keptObj, store), "content:sha256:kept-version");
      assert.equal(keptReads, 0);

      // 2. Active request caches immutable/projected subtrees so repeated versionOf avoids re-walking.
      let coldReads: number = 0;
      const payload = Object.freeze({
        rows: Object.freeze(Array.from({ length: 64 }, (_, i) => Object.freeze({ index: i, label: `item-${i}` }))),
      });
      const watched = new Proxy(payload, {
        ownKeys(target) {
          ++coldReads;
          return Reflect.ownKeys(target);
        },
      });
      const expectedVersion: string = versionOf({ wrap: payload }, store);

      // Control: when store.requests === 0, repeated calls walk every time.
      coldReads = 0;
      const uncached1: string = versionOf({ wrap: watched }, store);
      const uncached2: string = versionOf({ wrap: watched }, store);
      assert.equal(uncached1, expectedVersion);
      assert.equal(uncached2, expectedVersion);
      assert.equal(coldReads, 2);

      // Active request with store.immutable: first call populates activeEncodedParts, second call reuses with 0 reads.
      store.requests = 1;
      store.immutable.add(watched);
      coldReads = 0;
      const cached1: string = versionOf({ wrap: watched }, store);
      const readsAfterFirst: number = coldReads;
      const cached2: string = versionOf({ wrap: watched }, store);
      const cachedDirect: string = versionOf(watched, store);
      assert.equal(cached1, expectedVersion);
      assert.equal(cached2, expectedVersion);
      assert.equal(cachedDirect, versionOf(payload, store));
      assert.equal(readsAfterFirst, 1);
      assert.equal(coldReads, 1, "activeEncodedParts must reuse cached encoding with zero extra ownKeys walks");

      // Projected subtree (above PLAIN_LARGE so encodePlainContent emits a part) populates and reuses activeEncodedParts.
      let projReads: number = 0;
      const projRaw = Object.freeze({
        points: Object.freeze(Array.from({ length: 256 }, (_, i) => i * 1.5)),
      });
      const projWatched = new Proxy(projRaw, {
        ownKeys(target) {
          ++projReads;
          return Reflect.ownKeys(target);
        },
      });
      const projected = new Set<object>([projWatched]);
      const expectedProj: string = versionOf({ p: projRaw }, store);
      assert.equal(versionOf({ p: projWatched }, store, projected), expectedProj);
      assert.equal(versionOf({ p: projWatched }, store, projected), expectedProj);
      assert.equal(versionOf(projWatched, store, projected), versionOf(projRaw, store));
      assert.equal(projReads, 1);

      // Direct small projected root caches its encoded bytes on the first call and reuses them on subsequent calls.
      let smallProjReads: number = 0;
      const smallProjRaw = Object.freeze({ x: 10, y: 20 });
      const smallProjWatched = new Proxy(smallProjRaw, {
        ownKeys(target) {
          ++smallProjReads;
          return Reflect.ownKeys(target);
        },
      });
      const smallProjected = new Set<object>([smallProjWatched]);
      const expectedSmallProj: string = versionOf(smallProjRaw, store);
      assert.equal(versionOf(smallProjWatched, store, smallProjected), expectedSmallProj);
      assert.equal(versionOf(smallProjWatched, store, smallProjected), expectedSmallProj);
      assert.equal(smallProjReads, 1);
    } finally {
      db.close();
    }
  });

  test("digestBytes matches AutoMovieGeometryPicture.digestAutoMovieBytes across SHA-256 block boundaries", (): void => {
    for (const length of [0, 1, 55, 56, 63, 64, 65, 128, 1024]) {
      const bytes: Uint8Array = new Uint8Array(length);
      for (let i: number = 0; i < length; ++i) bytes[i] = (i * 37 + 13) & 0xff;
      assert.equal(
        digestBytes(bytes),
        AutoMovieGeometryPicture.digestAutoMovieBytes(bytes),
      );
    }
  });

  test("localVersionOf interns kept values in O(1), memoizes immutable Merkle subtrees, and preserves structural equality", (): void => {
    const db = createDatabase();
    try {
      const { store } = db;
      // Primitives and signed-zero / NaN distinctions.
      assert.equal(localVersionOf(null, store), "null");
      assert.equal(localVersionOf(undefined, store), "undefined");
      assert.notEqual(localVersionOf(0, store), localVersionOf(-0, store));

      // Distinct Float64 NaN bit payloads canonicalize to equal local versions.
      const nanBufA: ArrayBuffer = new ArrayBuffer(8);
      new DataView(nanBufA).setUint32(0, 1, true);
      new DataView(nanBufA).setUint32(4, 0x7ff80000, true);
      const nanBufB: ArrayBuffer = new ArrayBuffer(8);
      new DataView(nanBufB).setUint32(0, 0x12345678, true);
      new DataView(nanBufB).setUint32(4, 0x7ff90001, true);
      assert.equal(
        localVersionOf(new Float64Array(nanBufA), store),
        localVersionOf(new Float64Array(nanBufB), store),
      );

      // Record key order and Map insertion order do not affect structural hashes.
      assert.equal(
        localVersionOf({ b: 2, a: 1 }, store),
        localVersionOf({ a: 1, b: 2 }, store),
      );
      assert.equal(
        localVersionOf(new Map([["b", 2], ["a", 1]]), store),
        localVersionOf(new Map([["a", 1], ["b", 2]]), store),
      );

      // Sparse array holes differ from explicit undefined.
      // eslint-disable-next-line no-sparse-arrays
      assert.notEqual(localVersionOf([1, , 3], store), localVersionOf([1, undefined, 3], store));

      // O(1) kept-value interning via kept.id with zero property reads.
      let keptReads: number = 0;
      const keptObj = new Proxy({ nested: { a: 1 } }, {
        ownKeys(target) {
          ++keptReads;
          return Reflect.ownKeys(target);
        },
      });
      store.kept.set(keptObj, {
        id: 42,
        digest: null,
        bytes: undefined,
        named: [],
        version: "content:sha256:unused",
        contentDigest: "sha256:unused",
        encodedSize: 8,
        owners: new Map([[keptObj, 8]]),
      });
      assert.equal(localVersionOf(keptObj, store), "s:k:42");
      const wrappedKept1: string = localVersionOf({ unit: "u", body: keptObj }, store);
      const wrappedKept2: string = localVersionOf({ unit: "u", body: keptObj }, store);
      assert.equal(wrappedKept1, wrappedKept2);
      assert.equal(keptReads, 0);

      // Immutable Merkle subtree caches in store.localHashes and matches fresh clones bit-for-bit.
      let subtreeReads: number = 0;
      const subtreeRaw = Object.freeze({
        rows: Object.freeze(Array.from({ length: 16 }, (_, i) => Object.freeze({ i, v: i * 0.5 }))),
      });
      const watchedSubtree = new Proxy(subtreeRaw, {
        ownKeys(target) {
          ++subtreeReads;
          return Reflect.ownKeys(target);
        },
      });
      store.immutable.add(watchedSubtree);
      const cloneHash: string = localVersionOf({ wrap: structuredClone(subtreeRaw) }, store);
      const firstMemo: string = localVersionOf({ wrap: watchedSubtree }, store);
      const secondMemo: string = localVersionOf({ wrap: watchedSubtree }, store);
      const directMemo: string = localVersionOf(watchedSubtree, store);
      assert.equal(firstMemo, cloneHash);
      assert.equal(secondMemo, cloneHash);
      assert.equal(directMemo, localVersionOf(structuredClone(subtreeRaw), store));
      assert.equal(subtreeReads, 1);

      // Rejects functions, symbols, cycles, escaped handles, and duplicate structural map keys.
      assert.throws(() => localVersionOf(() => 1, store), TypeError);
      assert.throws(() => localVersionOf(Symbol("x"), store), TypeError);
      const cyclic: Record<string, unknown> = {};
      cyclic.self = cyclic;
      assert.throws(() => localVersionOf(cyclic, store), TypeError);
      const handle: object = {};
      store.handles.add(handle);
      assert.throws(() => localVersionOf({ handle }, store), /handle/);
      assert.throws(() => localVersionOf(new Map([[[1], "a"], [[1], "b"]]), store), TypeError);
    } finally {
      db.close();
    }
  });
});
