import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { fingerLoopDepth } from "./fingerLoopDepth";

describe("fingerLoopDepth", (): void => {
  test("takes the depth whose square and the breadth's sum to the half girth's square", (): void => {
    for (const [girth, breadth, depth] of [
      [10, 3, 4],
      [26, 5, 12],
      [34, 8, 15],
    ] satisfies [number, number, number][])
      assert.equal(fingerLoopDepth({ girth, breadth }), depth);
  });

  test("closes to zero depth when the girth is twice the breadth", (): void => {
    assert.equal(fingerLoopDepth({ girth: 36, breadth: 18 }), 0);
  });
});
