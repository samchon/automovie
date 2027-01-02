import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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

test("agrees with node:crypto at every length of the last blocks, through a view's own window", () => {
  // A multiplier of full period modulo 2^32 gives every byte value in no order of the blocks.
  let seed: number = 1;
  const backing = Uint8Array.from({ length: 400 }, () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24);
  for (let length: number = 0; length <= 200; ++length) {
    const view: Uint8Array = backing.subarray(3, 3 + length);
    assert.equal(digestSha256Bytes(view), `sha256:${createHash("sha256").update(view).digest("hex")}`, `${length} bytes`);
  }
  assert.equal(digestSha256Bytes(new Uint8Array(1_000_000).fill(0x61)),
    "sha256:cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0");
});

test("reads each byte once", () => {
  const reads = (length: number, digests: number = 1): number => {
    let count: number = 0;
    const counted = new Proxy(new Uint8Array(length), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++count;
        return Reflect.get(target, key, target) as unknown;
      },
    });
    for (let i: number = 0; i < digests; ++i) digestSha256Bytes(counted);
    return count;
  };
  // 100 and 200 bytes end in one padded block, 60 and 120 in two.
  for (const length of [0, 60, 100, 120, 200]) assert.equal(reads(length), length);
  // A second pass over the bytes would show.
  assert.equal(reads(100, 2), 200);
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

test("reused scratch state stays isolated after larger, smaller, failed, and re-entrant calls", () => {
  const large = Uint8Array.from({ length: 512 }, (_, i) => (i * 37) & 0xff);
  const small = bytes("abc");
  const expectedLarge = `sha256:${createHash("sha256").update(large).digest("hex")}`;
  const expectedSmall = "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

  assert.equal(digestSha256Bytes(large), expectedLarge);
  assert.equal(digestSha256Bytes(small), expectedSmall);

  // A throwing byte read mid-block must release scratch state so the next call matches standalone.
  const failing: ArrayLike<number> = {
    length: 128,
    get 0(): number {
      return 0x61;
    },
    get 1(): number {
      throw new Error("boom");
    },
  };
  assert.throws(() => digestSha256Bytes(failing), /boom/u);
  assert.equal(digestSha256Bytes(small), expectedSmall);

  // A nested re-entrant call inside a byte getter must not corrupt the outer digest.
  let nestedDigest: string = "";
  const outerBytes = bytes("outer-reentrant-payload-for-sha256");
  const expectedOuter = `sha256:${createHash("sha256").update(outerBytes).digest("hex")}`;
  const reentrantView = new Proxy(outerBytes, {
    get(target, key) {
      if (key === "5") nestedDigest = digestSha256Bytes(large);
      return Reflect.get(target, key, target) as unknown;
    },
  });
  assert.equal(digestSha256Bytes(reentrantView), expectedOuter);
  assert.equal(nestedDigest, expectedLarge);
  assert.equal(digestSha256Bytes(small), expectedSmall);
});
