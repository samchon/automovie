import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { edgeKindOf } from "./edgeKindOf";

describe("edgeKindOf", () => {
  test("classifies an edge by its uses and their directions", () => {
    assert.equal(edgeKindOf(1, 0), "open");
    assert.equal(edgeKindOf(1, 1), "open");
    assert.equal(edgeKindOf(2, 1), null);
    assert.equal(edgeKindOf(2, 0), "inconsistent");
    assert.equal(edgeKindOf(2, 2), "inconsistent");
    assert.equal(edgeKindOf(3, 1), "non-manifold");
  });
});
