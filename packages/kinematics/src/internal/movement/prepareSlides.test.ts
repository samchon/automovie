import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IRoute } from "./IRoute";
import { prepareSlides } from "./prepareSlides";

const leg: IRoute.ILeg = { start: 0, end: 4, length: 12, origin: { x: 0, y: 0, z: 0 },
  yaw: 0, reverse: false, curvature: 0, grade: 0,
  profile: { type: "profile", initial: 3, final: 3, peak: 3, ramp: 0, brake: 0 } };
const route = { start: 0, end: 8, legs: [leg, { ...leg, start: 4, end: 8 }] };
const slip = { from: 8, to: 16, ramp: 2, angle: 30, friction: 0.85, front: 1.2, peak: 10 };
const limit = { min: -35, max: 35 };

test("sliding rear wheels integrate both ramps once and hold the lost distance after exit", () => {
  const at = prepareSlides(route, [slip], 2.5, limit);
  assert.ok(at);
  const expected = 12 / Math.PI + 2 * Math.sqrt(3) - 8;
  const sin = vi.spyOn(Math, "sin");
  try {
    for (let i = 0; i < 1024; ++i) {
      const s = at({ index: 1, distance: 4 + i / 128 });
      assert.ok(Math.abs(s.delta - expected) < 1e-12);
    }
    assert.equal(sin.mock.calls.length, 0);
    assert.equal(at({ index: 0, distance: 9 }).yaw, 15);
    assert.equal(sin.mock.calls.length, 1);
  } finally {
    sin.mockRestore();
  }
  assert.deepEqual(at({ index: 1, distance: 0 }), at({ index: 0, distance: 12 }));
  const locked = prepareSlides(route, [{ ...slip, handbrake: true }], 2.5, limit);
  assert.ok(locked);
  assert.deepEqual(locked({ index: 1, distance: 1 }), { yaw: 30, rate: 0, delta: -5 });
  assert.deepEqual(locked({ index: 1, distance: 4 }), { yaw: 0, rate: 1, delta: -8 });
});

test("a slide refuses overlapping windows, excess steering and insufficient grip", () => {
  assert.equal(prepareSlides(route, [slip, slip], 2.5, limit), null);
  assert.equal(prepareSlides(route, [{ ...slip, angle: -36 }], 2.5, limit), null);
  assert.equal(prepareSlides({ ...route, legs: [leg, { ...leg, profile: {
    type: "profile", initial: 0, final: 3, peak: 3, ramp: 0.2, brake: 0,
  } }] }, [slip], 2.5, limit), null);
});
