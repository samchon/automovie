import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { hashOf } from "./hashOf";

void test("matches the published 32-bit FNV-1a vectors", (): void => {
  // Fowler, Noll and Vo test vectors: "" is the offset basis, "a" and "foobar".
  assert.equal(hashOf(""), 0x811c9dc5);
  assert.equal(hashOf("a"), 0xe40c292c);
  assert.equal(hashOf("foobar"), 0xbf9cf968);
});
