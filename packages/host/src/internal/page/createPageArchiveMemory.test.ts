import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createPageArchiveMemory } from "./createPageArchiveMemory";

describe("createPageArchiveMemory", () => {
  const bytes = (length: number, fill: number): Uint8Array =>
    new Uint8Array(length).fill(fill);


  test("an archive larger than the budget is never retained", () => {
    const store = createPageArchiveMemory(50);
    store.write("v1/big", bytes(51, 1));
    assert.equal(store.read("v1/big"), undefined);
    // Exactly the budget fits.
    const exact: Uint8Array = bytes(50, 2);
    store.write("v1/exact", exact);
    assert.equal(store.read("v1/exact"), exact);
  });

  test("kept archives stay, and only one that does not fit beside them is read from the disk again", () => {
    const store = createPageArchiveMemory(100);
    const disk: string[] = [];
    const serve = (key: string): void => {
      if (store.read(key) !== undefined) return;
      const fill = store.beginFill(key);
      disk.push(key);
      fill(bytes(40, 1));
    };
    // Every page of a run asks for the same archives in the same order.
    for (let page: number = 0; page < 3; ++page) ["a", "b", "c"].forEach(serve);
    assert.deepEqual(disk, ["a", "b", "c", "c", "c"]);
    // A replaced archive gives its room to the next one that is read.
    store.delete("a");
    ["c", "a", "b", "c", "a"].forEach(serve);
    assert.deepEqual(disk.slice(5), ["c", "a", "a"]);
  });

  test("rewriting one key replaces its bytes instead of doubling them", () => {
    const store = createPageArchiveMemory(100);
    store.write("v1/a", bytes(60, 1));
    store.write("v1/b", bytes(40, 2));
    // 60 + 40 fill the budget, and `a` gives its own room free before it is written again.
    const smaller: Uint8Array = bytes(50, 3);
    store.write("v1/a", smaller);
    assert.equal(store.read("v1/a"), smaller);
    assert.equal(store.read("v1/b")!.byteLength, 40);
  });

  test("an oversize rewrite removes the smaller prior bytes of the same key", () => {
    const store = createPageArchiveMemory(50);
    store.write("v1/a", bytes(30, 1));
    assert.equal(store.read("v1/a")!.byteLength, 30);
    store.write("v1/a", bytes(51, 2));
    assert.equal(store.read("v1/a"), undefined);
  });

  test("delete removes one key and frees its byte budget", () => {
    const store = createPageArchiveMemory(80);
    store.write("v1/a", bytes(50, 1));
    store.delete("v1/a");
    assert.equal(store.read("v1/a"), undefined);
    const b: Uint8Array = bytes(80, 2);
    store.write("v1/b", b);
    assert.equal(store.read("v1/b"), b);
  });

  test("a late disk read cannot refill a replaced or cleared entry", () => {
    const store = createPageArchiveMemory(100);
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
    const store = createPageArchiveMemory(100);
    store.write("v1/a", bytes(40, 1));
    store.write("v1/b", bytes(40, 2));
    store.clear();
    assert.equal(store.read("v1/a"), undefined);
    assert.equal(store.read("v1/b"), undefined);
  });
});
