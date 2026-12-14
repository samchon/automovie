import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinMemoryStore } from "./createHumanSkinMemoryStore";

describe("createHumanSkinMemoryStore", () => {
  const bytes = (length: number, fill: number): Uint8Array =>
    new Uint8Array(length).fill(fill);

  test("reads back written bytes and reports absence", () => {
    const store = createHumanSkinMemoryStore(100);
    assert.equal(store.read("v1/aa"), undefined);
    const archive: Uint8Array = bytes(40, 1);
    store.write("v1/aa", archive);
    assert.equal(store.read("v1/aa"), archive);
  });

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

  test("clear releases every retained archive", () => {
    const store = createHumanSkinMemoryStore(100);
    store.write("v1/a", bytes(40, 1));
    store.write("v1/b", bytes(40, 2));
    store.clear();
    assert.equal(store.read("v1/a"), undefined);
    assert.equal(store.read("v1/b"), undefined);
  });
});
