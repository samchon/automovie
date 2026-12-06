import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionProfileRealizeEqual } from "./constructionProfileRealizeEqual";

describe("constructionProfileRealizeEqual", () => {
  test("compares records by their defined keys in any order", () => {
    assert.equal(constructionProfileRealizeEqual({ a: 1, b: { c: [2, 3] } }, { b: { c: [2, 3] }, a: 1 }), true);
    assert.equal(constructionProfileRealizeEqual({ a: 1, b: undefined }, { a: 1 }), true);
  });

  test("tells apart a missing key, a different value and a different order of items", () => {
    assert.equal(constructionProfileRealizeEqual({ a: 1, b: 2 }, { a: 1 }), false);
    assert.equal(constructionProfileRealizeEqual({ a: 1 }, { a: 2 }), false);
    assert.equal(constructionProfileRealizeEqual([1, 2], [2, 1]), false);
    assert.equal(constructionProfileRealizeEqual([1], [1, 1]), false);
  });

  test("never matches an array with a record or null with a record", () => {
    assert.equal(constructionProfileRealizeEqual([1], { 0: 1 }), false);
    assert.equal(constructionProfileRealizeEqual(null, {}), false);
    assert.equal(constructionProfileRealizeEqual({}, null), false);
  });

  test("compares scalars by identity", () => {
    assert.equal(constructionProfileRealizeEqual("x", "x"), true);
    assert.equal(constructionProfileRealizeEqual(0, -0), true);
    assert.equal(constructionProfileRealizeEqual(1, "1"), false);
  });
});
