import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { same } from "./same";

test("compares primitives by identity, telling signed zeros and NaN apart as Object.is does", () => {
  assert.equal(same(1, 1), true);
  assert.equal(same("a", "a"), true);
  assert.equal(same(undefined, undefined), true);
  assert.equal(same(NaN, NaN), true);
  assert.equal(same(0, -0), false);
  assert.equal(same(1, "1"), false);
  assert.equal(same(null, {}), false);
});

test("compares plain records and arrays by their own entries, deeply", () => {
  assert.equal(same({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), true);
  assert.equal(same({ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }), false);
  // A key the other lacks, even with an undefined value, differs.
  assert.equal(same({ a: undefined }, { b: undefined }), false);
  assert.equal(same({ a: 1 }, { a: 1, b: 2 }), false);
  assert.equal(same([1, 2], [1, 2, 3]), false);
  assert.equal(same({ t: -0 }, { t: 0 }), false);
});
