import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sameFlameOnInterval } from "./sameFlameOnInterval";

void test("matches two absent intervals and equal seconds", () => {
  assert.equal(sameFlameOnInterval(undefined, undefined), true);
  assert.equal(sameFlameOnInterval({ start: 1, end: 2 }, { end: 2, start: 1 }), true);
  assert.equal(sameFlameOnInterval({ start: 0, end: 2 }, { start: -0, end: 2 }), true);
});

void test("refuses one absent side and any differing second", () => {
  assert.equal(sameFlameOnInterval({ start: 1, end: 2 }, undefined), false);
  assert.equal(sameFlameOnInterval(undefined, { start: 1, end: 2 }), false);
  assert.equal(sameFlameOnInterval({ start: 1, end: 2 }, { start: 1, end: 3 }), false);
  assert.equal(sameFlameOnInterval({ start: 1, end: 2 }, { start: 0.5, end: 2 }), false);
});
