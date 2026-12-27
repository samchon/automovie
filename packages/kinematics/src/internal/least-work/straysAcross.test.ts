import assert from "node:assert/strict";
import { test } from "vitest";

import { straysAcross } from "./straysAcross";

test("a change of jerk alone separates two cubics at the exact Hermite error", () => {
  for (const length of [0.25, 1, 2])
    for (const place of [0.125, 0.25, 0.5, 0.75, 0.875]) {
      // Integrate a unit jump three times and subtract the cubic fixed
      // by its two endpoint values and rates at the stationary point.
      const c = Math.min(place, 1 - place);
      const peak = 1 - 2 * (1 - c) / (3 - 2 * c);
      const s = place <= 0.5 ? peak : 1 - peak;
      const h = length * (1 - place);
      const position = h * h * h / 6;
      const rate = h * h / 2;
      const elapsed = Math.max(0, s - place) * length;
      const actual = elapsed * elapsed * elapsed / 6;
      const joined = s * s * ((3 - 2 * s) * position + (s - 1) * length * rate);
      const threshold = 1 / Math.abs(joined - actual);
      for (const factor of [0.999, 1.001]) {
        const jump = { rate: 0, acceleration: 0, jerk: threshold * factor };
        assert.equal(straysAcross(jump, length, place), factor > 1);
        if (factor > 1) assert.ok(straysAcross(jump, length));
      }
    }
  const middle = { rate: 0, acceleration: 0, jerk: 192 };
  assert.equal(straysAcross(middle, 1, 0.5), false);
  assert.equal(straysAcross(middle, 1), false);
});

test("the first cut keeps an acceleration jump even just below 62 tolerances per second squared", (): void => {
  // The curve is flat then accelerates. Its Hermite interpolant misses it most before the bend.
  const place = 1 - (5 - Math.sqrt(13)) / 6;
  const s = (3 * place - 1) / (3 * place);
  for (const acceleration of [61.9, 61.95]) {
    const rate = acceleration * (1 - place);
    const end = rate * (1 - place) / 2;
    const miss = Math.abs(s * s * ((3 - 2 * s) * end + (s - 1) * rate));
    const jump = { rate: 0, acceleration };
    assert.equal(straysAcross(jump, 1, place), miss > 1);
    assert.equal(straysAcross(jump, 1), miss > 1);
    assert.equal(straysAcross(jump, 1, 0.5), false);
  }
});

/** The most that the cubic with the place and the rate of a line that rests up to `place` and then rises by 1 misses it by, over one second. */
const missOf = (place: number): number => {
  // H(s) = a s³ + b s². On each side solve H'(s) = slope.
  const a = 1 - 2 * (1 - place);
  const b = 3 * (1 - place) - 1;
  const candidates = [0, place, 1];
  for (const [start, end, slope] of [[0, place, 0], [place, 1, 1]] as const) {
    const d = b * b + 3 * a * slope;
    if (d < 0) continue;
    const roots = a === 0 ? [slope / (2 * b)] :
      [(-b + Math.sqrt(d)) / (3 * a), (-b - Math.sqrt(d)) / (3 * a)];
    for (const s of roots) if (start < s && s < end) candidates.push(s);
  }
  return Math.max(...candidates.map((s) => Math.abs(s * s * (b + a * s) - Math.max(0, s - place))));
};

test("a cubic misses a corner by as much as its place in the time tells", (): void => {
  for (const place of [0.02, 0.1, 0.16, 0.2, 0.3, 0.5, 0.7, 0.86, 0.98]) {
    const jump: number = 1 / missOf(place);
    assert.equal(straysAcross({ rate: 1.01 * jump, acceleration: 0 }, 1, place), true, `${place}`);
    assert.equal(straysAcross({ rate: 0.99 * jump, acceleration: 0 }, 1, place), false, `${place}`);
    // Without a place the worst one counts, so nothing that strays anywhere is left out.
    assert.equal(straysAcross({ rate: 1.01 * jump, acceleration: 0 }, 1), true, `anywhere: ${place}`);
  }
  assert.equal(straysAcross({ rate: 6.7, acceleration: 0 }, 1), false);
});
