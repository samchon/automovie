import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { sameQuadraticNormal } from "./sameQuadraticNormal";

describe("sameQuadraticNormal", () => {
  test("accepts equal pairs in the same order", () => {
    assert.equal(sameQuadraticNormal([[0, 1], [1, 2]], [[0, 1], [1, 2]]), true);
    assert.equal(sameQuadraticNormal([], []), true);
  });

  test("refuses a changed index, weight or length", () => {
    assert.equal(sameQuadraticNormal([[0, 1]], [[1, 1]]), false);
    assert.equal(sameQuadraticNormal([[0, 1]], [[0, 2]]), false);
    assert.equal(sameQuadraticNormal([[0, 1]], [[0, 1], [1, 2]]), false);
  });
});
