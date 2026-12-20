import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareRoute } from "./prepareRoute";
import { sampleRoute } from "./sampleRoute";

test("a quarter circle ends on the perpendicular tangent and holds through a stop", () => {
  const route = prepareRoute({ start: { x: 0, z: 0, heading: 0 }, cruise: 1, acceleration: 1, deceleration: 1,
    legs: [{ kind: "turn", radius: 2, angle: 90, pause: 1 }, { kind: "straight", length: 2, reverse: true }],
    speeds: [0, 0] });
  assert.ok(route);
  const stop = sampleRoute(route, Math.PI + 1.5);
  assert.equal(stop.speed, 0);
  assert.ok(Math.abs(stop.frame.position.x - 2) < 1e-12);
  assert.ok(Math.abs(stop.frame.position.z - 2) < 1e-12);
  assert.ok(Math.abs(sampleRoute(route, route.end).frame.position.x) < 1e-12);
  assert.ok(Math.abs(route.end - Math.PI - 5) < 1e-12);
});

test("timed positions pass through extrema without overshoot in either read order", () => {
  const route = prepareRoute({ kind: "timed", samples: [
    { x: 0, z: 0, time: 2 }, { x: 1, z: 1, time: 3 }, { x: 0, z: 3, time: 5 },
  ] });
  assert.ok(route);
  for (const time of [5, 3.75, 2.25, 3, 2.25, 4.875, 2]) {
    const { x, z }: { x: number; z: number } = sampleRoute(route, time).frame.position;
    assert.ok(Math.abs(z - (time - 2)) < 1e-12 && x >= 0 && x <= 1);
    if (time === 3) assert.equal(x, 1);
  }
  assert.equal(prepareRoute({ kind: "timed", samples: [
    { x: 1, z: 0, time: 1 }, { x: 2, z: 0, time: 1 },
  ] }), null);
});
