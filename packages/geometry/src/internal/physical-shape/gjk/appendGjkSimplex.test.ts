import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { appendGjkSimplex } from "./appendGjkSimplex";
import { createGjkSimplex } from "./createGjkSimplex";

describe("appendGjkSimplex", () => {
  it("packs each point after the last", () => {
    const simplex = createGjkSimplex();
    appendGjkSimplex(simplex, 1, 2, 3);
    appendGjkSimplex(simplex, 4, 5, 6);
    assert.equal(simplex.count, 2);
    assert.deepEqual([...simplex.points.subarray(0, 6)], [1, 2, 3, 4, 5, 6]);
  });
});
