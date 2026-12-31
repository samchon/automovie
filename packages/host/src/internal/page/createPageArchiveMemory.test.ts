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

  test("kept archives stay, and only one that does not fit beside them is read from the disk again", async () => {
    const store = createPageArchiveMemory(100);
    const disk: string[] = [];
    const serve = async (key: string): Promise<void> => {
      const read = async (): Promise<Uint8Array> => {
        disk.push(key);
        return bytes(40, 1);
      };
      await (store.fill(key, 40, read) ?? read());
    };
    // Every page of a run asks for the same archives in the same order.
    for (let page: number = 0; page < 3; ++page)
      for (const key of ["a", "b", "c"]) await serve(key);
    assert.deepEqual(disk, ["a", "b", "c", "c", "c"]);
    // A replaced archive gives its room to the next one that is read.
    store.delete("a");
    for (const key of ["c", "a", "b", "c", "a"]) await serve(key);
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

  test("a late disk read cannot refill a replaced or cleared entry", async () => {
    const store = createPageArchiveMemory(100);
    let release!: (value: Uint8Array) => void;
    const gate = new Promise<Uint8Array>((resolve) => { release = resolve; });
    const stale = store.fill("a", 40, () => gate);
    store.delete("a");
    const current: Uint8Array = bytes(40, 2);
    await store.fill("a", 40, async () => current);
    release(bytes(40, 1));
    await stale;
    assert.equal(store.read("a"), current);
    const pending = store.fill("b", 40, async () => bytes(40, 3));
    store.clear();
    await pending;
    assert.equal(store.read("b"), undefined);
  });

  test("deleting a different file preserves an outstanding fill", async () => {
    const store = createPageArchiveMemory(80);
    const archive = bytes(80, 3);
    const pending = store.fill("a", 80, async () => archive);
    assert.equal(store.fill("b", 1, async () => bytes(1, 4)), undefined);
    store.delete("b");
    await pending;
    assert.equal(store.read("a"), archive);
  });

  test("a failed fill frees its reservation for the next reader", async () => {
    const store = createPageArchiveMemory(80);
    const failure = store.fill("a", 80, async () => { throw new Error("read failed"); });
    assert.ok(failure);
    assert.equal(store.fill("a", 80, async () => bytes(80, 0)), failure);
    await assert.rejects(failure, /read failed/u);
    const archive = bytes(80, 3);
    assert.equal(await store.fill("b", 80, async () => archive), archive);
  });

  test("a generation mismatch drops stale bytes and refills", async () => {
    const memory = createPageArchiveMemory(100);
    memory.write("a", Uint8Array.of(1, 2), "g1");
    assert.deepEqual(memory.read("a", "g1"), Uint8Array.of(1, 2));
    assert.equal(memory.read("a", "g2"), undefined);
    assert.deepEqual(memory.read("a"), Uint8Array.of(1, 2));
    const filled: Uint8Array | undefined = await memory.fill(
      "a",
      2,
      async (): Promise<Uint8Array> => Uint8Array.of(3, 4),
      "g2",
    );
    assert.deepEqual(filled, Uint8Array.of(3, 4));
    assert.deepEqual(memory.read("a", "g2"), Uint8Array.of(3, 4));
    assert.equal(memory.read("a", "g1"), undefined);
  });

  test("a pending fill cannot install across a replacement", async () => {
    const memory = createPageArchiveMemory(100);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const pending: Promise<Uint8Array | undefined> | undefined = memory.fill(
      "a",
      2,
      async (): Promise<Uint8Array> => {
        await gate;
        return Uint8Array.of(1, 2);
      },
      "g1",
    );
    memory.write("a", Uint8Array.of(9, 9), "g2");
    release();
    assert.equal(await pending, undefined);
    assert.deepEqual(memory.read("a", "g2"), Uint8Array.of(9, 9));
    assert.equal(memory.fits("a", 2, "g2"), true);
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
