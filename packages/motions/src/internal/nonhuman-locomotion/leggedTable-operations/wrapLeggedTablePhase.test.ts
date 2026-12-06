import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { wrapLeggedTablePhase } from "./wrapLeggedTablePhase";

describe("wrapLeggedTablePhase", () => {
  test("keeps a share of a stride in [0, 1)", () => {
    assert.equal(wrapLeggedTablePhase(0.25), 0.25);
    assert.equal(wrapLeggedTablePhase(0), 0);
  });

  test("drops whole strides, forward or back", () => {
    assert.equal(wrapLeggedTablePhase(1), 0);
    assert.equal(wrapLeggedTablePhase(2.5), 0.5);
    assert.equal(wrapLeggedTablePhase(-0.25), 0.75);
  });
});
