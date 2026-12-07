import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { precedesByDegree } from "./precedesByDegree";

describe("precedesByDegree", () => {
  const degrees: Int32Array = Int32Array.from([2, 1, 1]);

  test("orders by live degree first", () => {
    assert.equal(precedesByDegree(degrees, 1, 0), true);
    assert.equal(precedesByDegree(degrees, 0, 1), false);
  });

  test("breaks a degree tie by ordinal", () => {
    assert.equal(precedesByDegree(degrees, 1, 2), true);
    assert.equal(precedesByDegree(degrees, 2, 1), false);
    assert.equal(precedesByDegree(degrees, 1, 1), false);
  });
});
