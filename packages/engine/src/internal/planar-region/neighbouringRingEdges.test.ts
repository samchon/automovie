import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { neighbouringRingEdges } from "./neighbouringRingEdges";

describe("neighbouringRingEdges", () => {
  it("pairs consecutive edges, including the closing edge with the first", () => {
    assert.equal(neighbouringRingEdges(5, 0, 1), true);
    assert.equal(neighbouringRingEdges(5, 2, 1), true);
    assert.equal(neighbouringRingEdges(5, 4, 0), true);
    assert.equal(neighbouringRingEdges(5, 0, 4), true);
  });

  it("separates edges that share no corner", () => {
    assert.equal(neighbouringRingEdges(5, 0, 2), false);
    assert.equal(neighbouringRingEdges(5, 1, 4), false);
    assert.equal(neighbouringRingEdges(4, 0, 2), false);
  });
});
