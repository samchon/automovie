import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsKeyPassing } from "./AutoMovieKinematicsKeyPassing";

test.each([-1, 1])("an exact half-second braking ramp keeps its end rate in direction %i", (sign) => {
  const tolerance = 2 ** -30;
  // Gain 0.5, then lose 0.375. The two half-second ramps cover 0.125 and 0.15625.
  for (const reverse of [false, true]) {
    const ways = [0.28125 * sign, sign];
    const seconds = [1 - tolerance, 64];
    const rates = AutoMovieKinematicsKeyPassing.rates({
      ways: reverse ? ways.reverse() : ways,
      seconds: reverse ? seconds.reverse() : seconds,
      stated: [0, null, 0],
      acceleration: reverse ? 1 : 2,
      braking: reverse ? 2 : 1,
      speed: null,
      jerk: 8,
      tolerance,
    });
    assert.deepEqual(rates, [0, sign * 0.125, 0]);
  }
});
