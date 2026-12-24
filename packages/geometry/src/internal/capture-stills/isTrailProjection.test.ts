import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { isTrailProjection } from "./isTrailProjection";

const P = { x: 0, y: 0, z: 0 };

describe("isTrailProjection", (): void => {
  test("a projected status carries a device point; an unprojected one carries none", (): void => {
    for (const status of ["in-frame", "outside", "depth-clipped"]) {
      assert.equal(isTrailProjection({ status, ndc: P }), true);
      assert.equal(isTrailProjection({ status }), false);
    }
    for (const status of ["behind", "unprojectable"]) {
      assert.equal(isTrailProjection({ status }), true);
      assert.equal(isTrailProjection({ status, ndc: P }), false);
    }
    assert.equal(isTrailProjection({ status: "lost", ndc: P }), false);
    assert.equal(isTrailProjection(undefined), false);
  });
});
