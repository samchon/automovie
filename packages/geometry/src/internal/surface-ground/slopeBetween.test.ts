import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySpace } from "../../space/AutoMovieGeometrySpace";
import { prepareGroundRule } from "./prepareGroundRule";
import { slopeBetween } from "./slopeBetween";

describe("slopeBetween", () => {
  test("a unit grade survives overflow and underflow of a squared span", () => {
    for (const span of [1e200, 1e-200]) {
      const plane = AutoMovieGeometrySpace.slopeBetween(
        { x: 0, y: 0, z: 0 }, { x: span, y: span, z: 0 },
      );
      assert.equal(plane.slopeX, 1);
      assert.equal(plane.slopeZ, 0);
      assert.equal(prepareGroundRule(plane).height(span, span), span);
    }
  });

  test("a diagonal shares an extreme rise between two finite slopes", () => {
    const plane = slopeBetween(
      { x: 0, y: 0, z: 0 },
      { x: 0.5, y: Number.MAX_VALUE, z: 0.5 },
    );
    assert.equal(plane.slopeX, Number.MAX_VALUE);
    assert.equal(plane.slopeZ, Number.MAX_VALUE);
    assert.equal(prepareGroundRule(plane).height(0.5, 0.5), Number.MAX_VALUE);
  });

  test("opposite offsets retain the plane height at the origin", () => {
    const plane = slopeBetween(
      { x: 1e16, y: 1, z: -1e16 },
      { x: 1e16 + 2, y: 5, z: -1e16 + 2 },
    );
    assert.equal(prepareGroundRule(plane).height(0, 0), 1);
  });

  test("climbs to the second point at any distance and stays level across it", () => {
    for (const run of [1e-9, 1, 1e9]) {
      const { height } = prepareGroundRule(slopeBetween({ x: 0, y: 5, z: 0 }, { x: 3 * run, y: 7, z: 4 * run }));
      assert.ok(Math.abs(height(3 * run, 4 * run) - 7) < 1e-14);
      assert.ok(Math.abs(height(-3 * run, -4 * run) - 3) < 1e-14);
      assert.ok(Math.abs(height(4 * run, -3 * run) - 5) < 1e-14);
    }
  });

  test("goes on past both points", () => {
    // One metre up per metre of X or Z, so y = x + z.
    const { height } = prepareGroundRule(slopeBetween({ x: 2, y: 5, z: 3 }, { x: 6, y: 13, z: 7 }));
    for (const [x, z, expected] of [[4, 5, 9], [10, 11, 21], [2, 3, 5], [7, 2, 9], [-2, -1, -3]] as const)
      assert.ok(Math.abs(height(x, z) - expected) < 1e-13);
  });

  test("refuses two points above one another", () => {
    assert.throws(() => slopeBetween({ x: 1, y: 0, z: 2 }, { x: 1, y: 9, z: 2 }), RangeError);
  });
});
