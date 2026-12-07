
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vectorConstructionViews } from "./vectorConstructionViews";

describe("vectorConstructionViews", () => {
  test("keeps a direction's components unscaled", () => {
    assert.deepEqual(vectorConstructionViews({ x: 0.6, y: -0.8, z: 0 }), [0.6, -0.8, 0]);
  });
});
