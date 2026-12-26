import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";

test("a rest-to-rest cubic has a nonzero slope scale between its knots", (): void => {
  // The first cubic rises from 0 to 1 with peak slope 3 at one quarter.
  const time = (after: number) => AutoMovieKinematicsPathTiming.time({
    along: [{
      curve: {
        kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 1),
        coefficients: Float64Array.of(0, 0, 12, -16, 1, after, 0, 0),
      },
      speed: null, acceleration: null, braking: null, jerk: null, limit: null,
    }],
    pace: { type: "eased" }, duration: 1, start: 0, end: 0,
    marks: [], rests: [], tolerance: 0.001,
  });
  assert.ok(time(0.002).success);
  const corner: ReturnType<typeof time> = time(0.004);
  assert.ok(!corner.success);
  assert.equal(corner.errors[0]?.kind, "conflict");
  assert.equal(corner.errors[0]?.value, 0.5);
});
