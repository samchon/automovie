import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { positiveMoments } from "./positiveMoments";

describe("positiveMoments", () => {
  it("accepts only three strictly positive moments", () => {
    assert.equal(positiveMoments({ x: 1, y: 2, z: 3 }), true);
    assert.equal(positiveMoments({ x: 1, y: 0, z: 3 }), false);
    assert.equal(positiveMoments({ x: 1, y: 2, z: -3 }), false);
  });
});
