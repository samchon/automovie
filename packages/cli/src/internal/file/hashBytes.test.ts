import assert from "node:assert/strict";
import { test } from "node:test";

import { hashBytes } from "./hashBytes";

test("hashes only the Buffer view without modifying its backing bytes", () => {
  const backing: Buffer = Buffer.from([33, 97, 98, 99, 63]);
  const slice: Buffer = backing.subarray(1, 4);
  assert.equal(slice.byteOffset, backing.byteOffset + 1);
  assert.equal(
    hashBytes(slice),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
  assert.deepEqual([...backing], [33, 97, 98, 99, 63]);
});

test("hashes raw Uint8Array bytes through a nonzero offset", () => {
  const backing: Uint8Array = Uint8Array.of(32, 0, 255, 128, 127, 33);
  const view: Uint8Array = new Uint8Array(backing.buffer, 1, 4);
  assert.equal(
    hashBytes(view),
    "049426b578cc61154a0dffb6e0fe305e12ac496d6e36e0d833d55fffc363fa51",
  );
  assert.deepEqual([...backing], [32, 0, 255, 128, 127, 33]);
});
