import assert from "node:assert/strict";
import { test } from "vitest";

import { GAUSS_LEGENDRE_4 } from "../motion-path/geometry/GAUSS_LEGENDRE_4";
import type { ITimingTrack } from "./ITimingTrack";
import { findBend } from "./findBend";
import { firstSlope } from "./firstSlope";
import { slopeAt } from "./slopeAt";
import { wayLength } from "./wayLength";

test.each([true, false])("wayLength uses closed form for scalars and 4-node quadrature for curved tracks (length %s)", (along) => {
  for (const cubics of [Float64Array.of(0.2, -0.3, 0.4, -0.1), new Float64Array(4), Float64Array.of(0, -0, -0, -0)]) {
    const track: ITimingTrack = {
      index: 0, along, knots: Float64Array.of(0.4, 1.8), cubics,
      squares: along ? Float64Array.of(cubics[0] ? 1 : 0) : new Float64Array(0),
      speed: 1, gain: 2, braking: 3, jerk: Infinity,
    };
    let reads = 0;
    const watched = new Proxy(cubics, {
      get(array, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++reads;
        return Reflect.get(array, key, array);
      },
    });
    const actual = wayLength({ ...track, cubics: watched }, 0, 0.4, 1.8);
    const half = (1.8 - 0.4) / 2;
    let sum = 0;
    for (const [node, weight] of GAUSS_LEGENDRE_4)
      sum += weight * slopeAt(track, 0, 0.4 + half + half * node)[0];
    if (along) {
      assert.equal(actual, sum * half);
      assert.equal(reads, 16);
    } else {
      const span = 1.8 - 0.4;
      const expected = 0 + span * (cubics[1]! + cubics[2]! * span + cubics[3]! * (span * span));
      assert.ok(Object.is(actual, expected));
      assert.ok(Math.abs(actual - sum * half) <= 1e-14);
      assert.equal(reads, 3);
    }
    for (const place of [0, 0.4, 1.1, 1.8, 2])
      assert.equal(firstSlope(track, 0, place), slopeAt(track, 0, place)[0]);
  }
});

test("the length of a way that turns back on its line is summed on each side of the turn", () => {
  // The speed of s - s^2 is |1 - 2s|, whose square is 1 - 4s + 4s^2. Its sums are 0.25 on each side of a half.
  const track: ITimingTrack = {
    index: 0, along: true, knots: Float64Array.of(0, 1), squares: Float64Array.of(1),
    cubics: Float64Array.of(-2, 2, 0, 0), turns: [[0.5]], speed: 1, gain: Infinity, braking: Infinity, jerk: Infinity,
  };
  assert.ok(Math.abs(wayLength(track, 0, 0, 1) - 0.5) < 1e-12);
  // From a quarter: 0.25 - 0.1875 before the turn and 0.25 behind it.
  assert.ok(Math.abs(wayLength(track, 0, 0.25, 1) - 0.3125) < 1e-12);
  // A turn outside the asked part does not split it: [s - s^2] from 0 to a quarter.
  assert.ok(Math.abs(wayLength(track, 0, 0, 0.25) - 0.1875) < 1e-12);
});

test.each([32, 64])("finding a bend reads two end ranges per piece for %i pieces", (count) => {
  let reads = 0;
  const source = new Float64Array(4 * count);
  const track: ITimingTrack = {
    index: 0, along: true, knots: Float64Array.from({ length: count + 1 }, (_, i) => i / count),
    squares: new Float64Array(count).fill(1),
    cubics: new Proxy(source, {
      get(array, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++reads;
        return Reflect.get(array, key, array);
      },
    }),
    speed: 1, gain: 2, braking: 3, jerk: 4,
  };
  assert.equal(findBend(track, []), null);
  // Each range uses the four coefficients of the change and the four of the square.
  assert.equal(reads, 2 * 8 * count);
  source[4 * (count - 1)] = 1;
  assert.equal(findBend(track, []), (count - 1) / count);
});
