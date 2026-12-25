
import assert from "node:assert/strict";
import { test } from "vitest";
import { encodeBase64 } from "./encodeBase64";

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

void test("matches the RFC 4648 section 10 test vectors", () => {
  const vectors: [string, string][] = [
    ["", ""],
    ["f", "Zg=="],
    ["fo", "Zm8="],
    ["foo", "Zm9v"],
    ["foob", "Zm9vYg=="],
    ["fooba", "Zm9vYmE="],
    ["foobar", "Zm9vYmFy"],
  ];
  for (const [input, output] of vectors) assert.equal(encodeBase64(bytes(input)), output);
});

void test("uses the last two alphabet letters for the top byte values", () => {
  assert.equal(encodeBase64(new Uint8Array([0xfb, 0xff, 0xff])), "+///");
});

void test("matches Buffer across chunk boundaries with nonzero byte offsets and exactly one read per byte", () => {
  for (const length of [6143, 6144, 6145, 6146, 12289]) {
    const backing: Uint8Array = new Uint8Array(length + 17).fill(0xaa);
    const slice: Uint8Array = backing.subarray(7, 7 + length);
    for (let i: number = 0; i < length; ++i) slice[i] = (i * 37 + 13) & 0xff;
    let indexedReads: number = 0;
    const counted: Uint8Array = new Proxy(slice, {
      get(target: Uint8Array, prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++indexedReads;
        const value: unknown = Reflect.get(target, prop, receiver);
        return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });
    const encoded: string = encodeBase64(counted);
    const expected: string = Buffer.from(slice.buffer, slice.byteOffset, slice.byteLength).toString("base64");
    assert.equal(encoded.length, 4 * Math.ceil(length / 3));
    assert.equal(encoded, expected);
    assert.equal(indexedReads, length);
  }
});
