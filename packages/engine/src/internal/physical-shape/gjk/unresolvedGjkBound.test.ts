import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { unresolvedGjkBound } from "./unresolvedGjkBound";

describe("unresolvedGjkBound", () => {
  it("encloses every distance, with no proof axis, in a fresh record per call", () => {
    const bound = unresolvedGjkBound();
    assert.deepEqual(bound, { lower: -Infinity, upper: Infinity });
    assert.equal(bound.axis, undefined);
    assert.notEqual(unresolvedGjkBound(), bound);
  });
});
