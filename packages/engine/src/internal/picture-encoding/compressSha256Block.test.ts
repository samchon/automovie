import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { SHA256_INITIAL_STATE } from "./SHA256_INITIAL_STATE";
import { compressSha256Block } from "./compressSha256Block";

void test("turns the initial state into the digest of the padded 'abc' block", () => {
  const block = new Uint8Array(64);
  block.set([0x61, 0x62, 0x63, 0x80]);
  block[63] = 24;
  const state = Uint32Array.from(SHA256_INITIAL_STATE);
  compressSha256Block(state, new Uint32Array(64), new DataView(block.buffer), 0);
  assert.deepEqual(
    [...state].map((word: number): string => word.toString(16).padStart(8, "0")).join(""),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

void test("reads the block at its offset and leaves the input bytes unchanged", () => {
  const block = new Uint8Array(64 + 64);
  block.set([0x61, 0x62, 0x63, 0x80], 64);
  block[127] = 24;
  const copy = block.slice();
  const state = Uint32Array.from(SHA256_INITIAL_STATE);
  compressSha256Block(state, new Uint32Array(64), new DataView(block.buffer), 64);
  assert.equal(state[0], 0xba7816bf);
  assert.deepEqual(block, copy);
});
