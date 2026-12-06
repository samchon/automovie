import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { same } from "./same";

describe("same", () => {
  test("compares numeric rows entry by entry, not by identity", () => {
    const row: number[] = [1, 2, 3];
    assert.equal(same(row, [1, 2, 3]), true);
    assert.equal(same(row, row), true);
    assert.equal(same(row, [1, 2, 4]), false);
    assert.equal(same(row, [1, 2]), false);
    assert.equal(same([NaN], [NaN]), false);
    assert.equal(same([0], [-0]), true);
  });

  test("refuses an array against a non-array", () => {
    assert.equal(same([1], { 0: 1 }), false);
    assert.equal(same(null, []), false);
  });

  test("descends nested tuples unless numeric rows are required", () => {
    assert.equal(same([[1, 2], [3]], [[1, 2], [3]]), true);
    assert.equal(same([[1, 2], [3]], [[1, 2], [4]]), false);
    assert.equal(same([[1, 2]], [[1, 2]], true), false);
  });

  test("compares records by their defined fields", () => {
    assert.equal(same({ a: [1], b: undefined }, { a: [1] }), true);
    assert.equal(same({ a: [1], c: null }, { a: [1], c: null }), true);
    assert.equal(same({ a: [1], c: null }, { a: [1] }), false);
    assert.equal(same({ a: "x" }, { a: "y" }), false);
    assert.equal(same({ a: { b: [2] } }, { a: { b: [2] } }), true);
  });

  test("compares primitives and null by value", () => {
    assert.equal(same("basis", "basis"), true);
    assert.equal(same(null, null), true);
    assert.equal(same(null, {}), false);
    assert.equal(same(1, 2), false);
  });
});
