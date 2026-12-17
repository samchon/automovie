import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinMemoryStore } from "./createHumanSkinMemoryStore";

describe("createHumanSkinMemoryStore", () => {
  const bytes = (length: number, fill: number): Uint8Array =>
    new Uint8Array(length).fill(fill);


  test("an archive larger than the budget is never retained", () => {
    const store = createHumanSkinMemoryStore(50);
    store.write("v1/big", bytes(51, 1));
    assert.equal(store.read("v1/big"), undefined);
    // Exactly the budget fits.
    const exact: Uint8Array = bytes(50, 2);
    store.write("v1/exact", exact);
    assert.equal(store.read("v1/exact"), exact);
  });

  test("evicts the least recently used entries first", () => {
    const store = createHumanSkinMemoryStore(100);
    const a: Uint8Array = bytes(40, 1);
    const b: Uint8Array = bytes(40, 2);
    const c: Uint8Array = bytes(40, 3);
    store.write("v1/a", a);
    store.write("v1/b", b);
    // Reading `a` makes `b` the least recently used.
    assert.equal(store.read("v1/a"), a);
    store.write("v1/c", c);
    assert.equal(store.read("v1/b"), undefined);
    assert.equal(store.read("v1/a"), a);
    assert.equal(store.read("v1/c"), c);
  });

  test("rewriting one key replaces its bytes instead of doubling them", () => {
    const store = createHumanSkinMemoryStore(100);
    store.write("v1/a", bytes(60, 1));
    store.write("v1/b", bytes(40, 2));
    // 60 + 40 fill the budget; rewriting `a` smaller must fit, not evict `b`.
    const smaller: Uint8Array = bytes(50, 3);
    store.write("v1/a", smaller);
    assert.equal(store.read("v1/a"), smaller);
    assert.equal(store.read("v1/b")!.byteLength, 40);
  });

  test("an oversize rewrite evicts any smaller prior entry for the same key", () => {
    const store = createHumanSkinMemoryStore(50);
    store.write("v1/a", bytes(30, 1));
    assert.equal(store.read("v1/a")!.byteLength, 30);
    store.write("v1/a", bytes(51, 2));
    assert.equal(store.read("v1/a"), undefined);
  });

  test("delete removes one key and frees its byte budget", () => {
    const store = createHumanSkinMemoryStore(80);
    store.write("v1/a", bytes(50, 1));
    store.delete("v1/a");
    assert.equal(store.read("v1/a"), undefined);
    const b: Uint8Array = bytes(80, 2);
    store.write("v1/b", b);
    assert.equal(store.read("v1/b"), b);
  });

  test("a late disk read cannot refill a replaced or cleared entry", () => {
    const store = createHumanSkinMemoryStore(100);
    const stale = store.beginFill("a");
    store.delete("a");
    const current: Uint8Array = bytes(40, 2);
    store.beginFill("a")(current);
    stale(bytes(40, 1));
    assert.equal(store.read("a"), current);
    const pending = store.beginFill("b");
    store.clear();
    pending(bytes(40, 3));
    assert.equal(store.read("b"), undefined);
  });

  test("clear releases every retained archive", () => {
    const store = createHumanSkinMemoryStore(100);
    store.write("v1/a", bytes(40, 1));
    store.write("v1/b", bytes(40, 2));
    store.clear();
    assert.equal(store.read("v1/a"), undefined);
    assert.equal(store.read("v1/b"), undefined);
  });
});
