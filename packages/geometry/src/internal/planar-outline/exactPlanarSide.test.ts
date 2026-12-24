import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { exactPlanarSide } from "./exactPlanarSide";
import { planarSide } from "./planarSide";

describe("exactPlanarSide", () => {
  test("tells left, right and on, also where rounding hides the side", () => {
    const from = { x: 0, y: 0 };
    const to = { x: 1, y: 1 };
    assert.equal(exactPlanarSide(from, to, { x: 0, y: 1 }), 1);
    assert.equal(exactPlanarSide(from, to, { x: 1, y: 0 }), -1);
    assert.equal(exactPlanarSide(from, to, { x: 0.5, y: 0.5 }), 0);
    const over = { x: 0.5, y: 0.5 + 2 ** -53 };
    assert.equal(exactPlanarSide(from, to, over), 1);
    assert.equal(planarSide(from, to, over), 0);
  });
});
