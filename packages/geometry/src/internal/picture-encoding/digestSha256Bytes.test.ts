import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { digestSha256Bytes } from "./digestSha256Bytes";
import { digestSha256InScript } from "./digestSha256InScript";

/** Digests that were worked out without the platform. */
const SCRIPTED: { count: number } = vi.hoisted(() => ({ count: 0 }));
vi.mock(import("./digestSha256InScript"), async (load) => {
  const { digestSha256InScript: real } = await load();
  return { digestSha256InScript: (bytes: Uint8Array): string => {
    ++SCRIPTED.count;
    return real(bytes);
  } };
});

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

for (const digest of [digestSha256Bytes, digestSha256InScript]) {
  test(`matches the FIPS 180-4 example digests by ${digest === digestSha256Bytes ? "the platform" : "the script"}`, () => {
    // NIST CSRC "SHA256.pdf" examples: one block, empty input, two blocks.
    assert.equal(digest(bytes("abc")), "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    assert.equal(digest(new Uint8Array(0)), "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    assert.equal(digest(bytes("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")),
      "sha256:248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1");
  });

  test(`pads a 56-byte tail and reads a view's own window by ${digest === digestSha256Bytes ? "the platform" : "the script"}`, () => {
    // 55 bytes fit the terminator and length in one block; 56 need two.
    const backing = new Uint8Array(70).fill(0x61);
    assert.equal(digest(backing.subarray(3, 3 + 56)), digest(new Uint8Array(56).fill(0x61)));
    assert.equal(digest(new Uint8Array(1_000_000).fill(0x61)),
      "sha256:cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0");
  });
}

test("the script works out a digest only where the platform has none", () => {
  SCRIPTED.count = 0;
  const known: string = digestSha256Bytes(bytes("abc"));
  assert.equal(SCRIPTED.count, 0);
  vi.stubGlobal("process", undefined);
  try {
    assert.equal(digestSha256Bytes(bytes("abc")), known);
  } finally {
    vi.unstubAllGlobals();
  }
  assert.equal(SCRIPTED.count, 1);
});
