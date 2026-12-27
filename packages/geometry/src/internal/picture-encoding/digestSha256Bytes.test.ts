import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { digestSha256Bytes } from "./digestSha256Bytes";

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

test("matches the FIPS 180-4 example digests", () => {
  // NIST CSRC "SHA256.pdf" examples: one block, empty input, two blocks.
  assert.equal(digestSha256Bytes(bytes("abc")), "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(digestSha256Bytes(new Uint8Array(0)), "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(digestSha256Bytes(bytes("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")),
    "sha256:248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1");
});

test("pads a 56-byte tail and reads a view's own window", () => {
  // 55 bytes fit the terminator and length in one block; 56 need two.
  const backing = new Uint8Array(70).fill(0x61);
  assert.equal(digestSha256Bytes(backing.subarray(3, 3 + 56)), digestSha256Bytes(new Uint8Array(56).fill(0x61)));
  assert.equal(digestSha256Bytes(new Uint8Array(1_000_000).fill(0x61)),
    "sha256:cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0");
});

test("computes digests deterministically without loading node:crypto from process.getBuiltinModule", () => {
  let called: boolean = false;
  vi.stubGlobal("process", {
    getBuiltinModule(): never {
      called = true;
      throw new Error("digestSha256Bytes must not load node:crypto");
    },
  });
  try {
    assert.equal(
      digestSha256Bytes(bytes("abc")),
      "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  } finally {
    vi.unstubAllGlobals();
  }
  assert.equal(called, false);
});
