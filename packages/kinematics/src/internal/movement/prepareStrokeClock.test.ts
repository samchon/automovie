import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMovementClock } from "./prepareMovementClock";
import { sampleRoute } from "./sampleRoute";

const rowing = {
  stroke: 2.4, catch: 62, finish: 43.5, slip: { catch: 7.7, finish: 14.1 }, clearance: 0.04,
  rhythm: { slope: 0.0084, intercept: 0.251, minimum: 26, maximum: 36.5 },
  slide: { driveEnd: 0.7, recoveryStart: 0.25 },
};
const model = { type: "reference", target: "model", id: "boat" } as const;

test("a catch at a stop is published on arrival, once", () => {
  const clock = prepareMovementClock({ type: "vehicle", model, guide: { type: "trajectory", rowing, trajectory: {
    start: { x: 0, z: 0, heading: 0 }, cruise: 1, acceleration: 1, deceleration: 1, speeds: [0, 0],
    legs: [{ kind: "straight", length: 2.4, pause: 2 }, { kind: "straight", length: 2.4 }],
  } } });
  assert.ok(clock?.route);
  assert.deepEqual(clock.instants.filter(({ name }) => name === "catch1"),
    [{ name: "catch1", time: clock.route.legs[0]!.end }]);
});

test("rowing events invert accelerating, cruising, braking and timed distances", () => {
  for (const trajectory of [
    { start: { x: 0, z: 0, heading: 0 }, time: 0, cruise: 1.3, acceleration: 0.3, deceleration: 0.3,
      legs: [{ kind: "straight", length: 12 }] },
    { kind: "timed", samples: [{ time: 3, x: 0, z: 0 }, { time: 5, x: 0, z: 3 }, { time: 9, x: 0, z: 12 }] },
  ] as const) {
    const clock = prepareMovementClock({ type: "vehicle", model, guide: { type: "trajectory", trajectory, rowing } });
    const route = clock?.route;
    assert.ok(clock && route?.rowing);
    assert.equal(route.rowing.catches.length, 6);
    for (const { name, time } of clock.instants) {
      if (!/^(catch|extract)/.test(name)) continue;
      const n = Number(name.at(-1));
      const sample = sampleRoute(route, time);
      const distance = route.rowing.offsets[sample.index]! + sample.distance;
      const phase = name.startsWith("catch") ? 0 : route.rowing.drives[n]!;
      // Roundoff from the distance inverse and the matching forward evaluation.
      assert.ok(Math.abs(distance - (n + phase) * rowing.stroke) <= 32 * Number.EPSILON * 12);
    }
  }
});
