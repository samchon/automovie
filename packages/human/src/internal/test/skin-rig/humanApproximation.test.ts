import { AutoMovieGeometryMath as M, AutoMovieGeometryTolerance } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation as within } from "./humanApproximation";

test("measure final displacement against the local feature even after translation", () => {
  for (const x of [0, -1024]) {
    const origin = [x, 0, 0] as const;
    assert.ok(within.position([x, 0.3, 0.39], origin, 100));
    assert.ok(within.position([x, 0.3, 0.4], origin, 100));
    assert.ok(!within.position([x, 0.4, 0.4], origin, 100));
    assert.ok(!within.position(origin, origin, 0));
  }
  for (const reference of [100, -100, 0]) {
    const characteristic = reference === 0 ? 100 : 1000;
    assert.ok(within.size(reference + 0.49, reference, characteristic));
    assert.ok(within.size(reference - 0.5, reference, characteristic));
    assert.ok(!within.size(reference + 0.51, reference, characteristic));
  }
  assert.ok(!within.size(0, 0));
  assert.ok(!within.size(NaN, 200));
});

test("use the shortest turn and distinguish a reversed or missing normal", () => {
  for (const degrees of [0.49, 0.5, 0.51]) {
    const a = M.radians(degrees);
    assert.equal(within.direction([M.cos(a), M.sin(a), 0], [1, 0, 0]), degrees <= 0.5);
    assert.equal(within.angle(720 - degrees, -360), degrees <= 0.5);
    // Twisting about the measured normal leaves it unchanged.
    const twist = { x: M.sin(a / 2), y: 0, z: 0, w: M.cos(a / 2) };
    const opposite = { x: -twist.x, y: 0, z: 0, w: -twist.w };
    const rest = { x: 0, y: 0, z: 0, w: 1 };
    assert.ok(AutoMovieGeometryTolerance.withinRotation(twist, opposite));
    for (const q of [twist, opposite])
      assert.equal(AutoMovieGeometryTolerance.withinRotation(q, rest), degrees <= 0.5);
  }
  assert.ok(within.angle(-180, 180));
  assert.ok(within.direction([0, 2, 0], [0, 3, 0]));
  assert.ok(!within.direction([0, -2, 0], [0, 3, 0]));
  assert.ok(!within.direction([0, 0, 0], [1, 0, 0]));
});
