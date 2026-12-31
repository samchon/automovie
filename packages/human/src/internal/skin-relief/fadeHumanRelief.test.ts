import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fadeHumanRelief } from "./fadeHumanRelief";

// Independent of the stored powers and their interpolation. Sum the
// positive series for exp(x) backwards to avoid cancellation. Through
// x = 12.0625 its tail is bounded by x^65 / (65! (1 - x/66)) < 3e-21
// before roundoff. The reciprocal gives the requested decay.
function decay(power: number): number {
  let sum = 1;
  for (let k = 64; k > 0; --k) sum = 1 + power * sum / k;
  return 1 / sum;
}

test("a stored fade is the exponential within a millionth, and nothing beyond its end", (): void => {
  for (let power: number = 0; power <= 12; power += 0.013)
    assert.ok(Math.abs(fadeHumanRelief(power) / AutoMovieGeometryMath.exp(-power) - 1) < 1e-6, `power ${power}`);
  assert.equal(fadeHumanRelief(0), 1);
  assert.equal(fadeHumanRelief(12.1), 0);
  assert.equal(fadeHumanRelief(Infinity), 0);
});

test.each([16, 32, 48, 96])("Bound relief approximation error and skip pores on fully vermilion samples — the stored fade keeps both sides of %i half steps ordered within the stated error", (count) => {
  let worst = 0;
  let rising = 0;
  let accumulated = 0;
  let total = 0;
  for (let k = 0; k < count; ++k) {
    const centre = k / 8;
    assert.equal(fadeHumanRelief(centre), AutoMovieGeometryMath.exp(-centre));
    let last = Infinity;
    for (const offset of [0.03125, 0.06249, 0.0625 - 1e-10, 0.0625, 0.0625 + 1e-10, 0.09375]) {
      const power = centre + offset;
      const actual = fadeHumanRelief(power);
      const expected = decay(power);
      if (actual > last) ++rising;
      last = actual;
      worst = Math.max(worst, Math.abs(actual / expected - 1));
      accumulated += Math.abs(actual - expected);
      total += expected;
    }
  }
  assert.deepEqual({ rising, worst: worst < 6.4e-7, total: accumulated < 6.4e-7 * total },
    { rising: 0, worst: true, total: true }, JSON.stringify({ rising, worst, accumulated, total }));
  assert.ok(fadeHumanRelief(12.0625 - 1e-10) > 0);
  assert.equal(fadeHumanRelief(12.0625), 0);
  assert.ok(decay(12.0625) < 6.2e-6);
});
