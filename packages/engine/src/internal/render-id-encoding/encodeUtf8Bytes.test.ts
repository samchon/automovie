import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { encodeUtf8Bytes } from "./encodeUtf8Bytes";

void test("encodes all four byte widths in the original string order", () => {
  assert.deepEqual(encodeUtf8Bytes("A\u00e9\u20ac\u{1f600}"), [
    0x41, 0xc3, 0xa9, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x98, 0x80,
  ]);
});

void test("matches the platform replacement policy for unpaired surrogates", () => {
  const mixed = "\ud800x\udc00\ud800\ud83d\ude00";
  assert.deepEqual(encodeUtf8Bytes(mixed), Array.from(new TextEncoder().encode(mixed)));
  assert.deepEqual(encodeUtf8Bytes("\ud800"), [0xef, 0xbf, 0xbd]);
});
