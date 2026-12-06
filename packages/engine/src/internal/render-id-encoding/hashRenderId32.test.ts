import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { hashRenderId32 } from "./hashRenderId32";

void test("matches the unsigned published FNV-1a vectors", () => {
  assert.equal(hashRenderId32(""), 0x811c9dc5);
  assert.equal(hashRenderId32("a"), 0xe40c292c);
  assert.equal(hashRenderId32("foobar"), 0xbf9cf968);
});

void test("hashes non-ASCII UTF-8 bytes rather than JavaScript code units", () => {
  const text = "\u00e9\ud800\u{1f600}";
  let expected = 0x811c9dc5n;
  for (const byte of new TextEncoder().encode(text))
    expected = ((expected ^ BigInt(byte)) * 0x01000193n) & 0xffffffffn;
  assert.equal(hashRenderId32(text), Number(expected));
});
