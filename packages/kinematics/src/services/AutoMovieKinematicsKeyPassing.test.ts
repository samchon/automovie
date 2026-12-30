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

test("rates covers zero-jerk, speed-capped, reversal/stated skips, linear key scaling, and edit/restore parity", () => {
  // Zero-jerk closed form with speed cap and interior reversal (reversing key is forced to 0 without solving).
  const zeroJerk = AutoMovieKinematicsKeyPassing.rates({
    ways: [4, 4, -3],
    seconds: null,
    stated: [0, null, null, 0],
    acceleration: 2,
    braking: 2,
    speed: 3,
    jerk: null,
    tolerance: 1e-9,
  });
  assert.equal(zeroJerk[0], 0);
  assert.ok(zeroJerk[1]! > 0 && zeroJerk[1]! <= 3 + 1e-12);
  assert.equal(zeroJerk[2], 0);
  assert.equal(zeroJerk[3], 0);

  // Speed-capped finite-jerk span respects speed ceiling and scales when given tight per-span budgets.
  const cappedFree = AutoMovieKinematicsKeyPassing.rates({
    ways: [2, 2],
    seconds: null,
    stated: [0, null, 0],
    acceleration: 4,
    braking: 4,
    speed: 1.5,
    jerk: 12,
    tolerance: 1e-9,
  });
  assert.ok(cappedFree[1]! > 0 && cappedFree[1]! <= 1.5 + 1e-12);
  const cappedTimed = AutoMovieKinematicsKeyPassing.rates({
    ways: [2, 2],
    seconds: [2, 2],
    stated: [0, null, 0],
    acceleration: 4,
    braking: 4,
    speed: 1.5,
    jerk: 12,
    tolerance: 1e-9,
  });
  assert.ok(cappedTimed[1]! >= 0 && cappedTimed[1]! <= 1.5 + 1e-12);

  // Already-stated interior keys perform zero acceleration/braking search and scale linearly for N=16 vs 2N=32.
  const countReads = (n: number): number => {
    let reads = 0;
    const rawWays = Array.from({ length: n }, () => 1);
    const ways = new Proxy(rawWays, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
        const v = Reflect.get(target, prop, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    const out = AutoMovieKinematicsKeyPassing.rates({
      ways,
      seconds: Array.from({ length: n }, () => 1),
      stated: Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? 0 : 1)),
      acceleration: 2,
      braking: 2,
      speed: 2,
      jerk: 8,
      tolerance: 1e-9,
    });
    assert.equal(out.length, n + 1);
    assert.equal(out[1], 1);
    return reads;
  };
  const r16 = countReads(16);
  const r32 = countReads(32);
  assert.ok(r32 <= 2 * r16 + 4);

  // Edit and restore parity.
  const edited = AutoMovieKinematicsKeyPassing.rates({
    ways: [4, 4, -3],
    seconds: null,
    stated: [0, null, null, 0],
    acceleration: 4,
    braking: 2,
    speed: 3,
    jerk: null,
    tolerance: 1e-9,
  });
  const restored = AutoMovieKinematicsKeyPassing.rates({
    ways: [4, 4, -3],
    seconds: null,
    stated: [0, null, null, 0],
    acceleration: 2,
    braking: 2,
    speed: 3,
    jerk: null,
    tolerance: 1e-9,
  });
  assert.deepEqual(restored, zeroJerk);
  assert.ok(edited[1]! >= zeroJerk[1]!);
});
