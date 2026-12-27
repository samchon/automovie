import assert from "node:assert/strict";
import { test } from "vitest";

import { straysAcross } from "./straysAcross";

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
