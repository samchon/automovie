import assert from "node:assert/strict";
import { test } from "vitest";

import { straysAcross } from "./straysAcross";

/** The most that the cubic with the place and the rate of a line that rests up to `place` and then rises by 1 misses it by, over one second. */
const missOf = (place: number): number => {
  const [end, rate] = [1 - place, 1];
  let most: number = 0;
  for (let step: number = 1; step < 2000; ++step) {
    const s: number = step / 2000;
    const cubic: number = s * s * (3 - 2 * s) * end + s * s * (s - 1) * rate;
    most = Math.max(most, Math.abs(cubic - Math.max(0, s - place)));
  }
  return most;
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
