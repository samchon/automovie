import { AutoMovieGeometryMath, AutoMovieGeometryTolerance } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation } from "./humanApproximation";

test("measure final displacement against the local feature even after translation", () => {
  for (const x of [0, -1024]) {
    const origin = [x, 0, 0] as const;
    assert.ok(humanApproximation.position([x, 0.3, 0.39], origin, 100));
    assert.ok(humanApproximation.position([x, 0.3, 0.4], origin, 100));
    assert.ok(!humanApproximation.position([x, 0.4, 0.4], origin, 100));
    assert.ok(!humanApproximation.position(origin, origin, 0));
  }
  for (const reference of [100, -100, 0]) {
    const characteristic = reference === 0 ? 100 : 1000;
    assert.ok(humanApproximation.size(reference + 0.49, reference, characteristic));
    assert.ok(humanApproximation.size(reference - 0.5, reference, characteristic));
    assert.ok(!humanApproximation.size(reference + 0.51, reference, characteristic));
  }
  assert.ok(!humanApproximation.size(0, 0));
  assert.ok(!humanApproximation.size(NaN, 200));
});

test("use the shortest turn and distinguish a reversed or missing normal", () => {
  for (const degrees of [0.49, 0.5, 0.51]) {
    const a = AutoMovieGeometryMath.radians(degrees);
    assert.equal(humanApproximation.direction([AutoMovieGeometryMath.cos(a), AutoMovieGeometryMath.sin(a), 0], [1, 0, 0]), degrees <= 0.5);
    assert.equal(humanApproximation.angle(720 - degrees, -360), degrees <= 0.5);
    // Twisting about the measured normal leaves it unchanged.
    const twist = { x: AutoMovieGeometryMath.sin(a / 2), y: 0, z: 0, w: AutoMovieGeometryMath.cos(a / 2) };
    const opposite = { x: -twist.x, y: 0, z: 0, w: -twist.w };
    const rest = { x: 0, y: 0, z: 0, w: 1 };
    assert.ok(AutoMovieGeometryTolerance.withinRotation(twist, opposite));
    for (const q of [twist, opposite])
      assert.equal(AutoMovieGeometryTolerance.withinRotation(q, rest), degrees <= 0.5);
  }
  assert.ok(humanApproximation.angle(-180, 180));
  assert.ok(humanApproximation.direction([0, 2, 0], [0, 3, 0]));
  assert.ok(!humanApproximation.direction([0, -2, 0], [0, 3, 0]));
  assert.ok(!humanApproximation.direction([0, 0, 0], [1, 0, 0]));
});
