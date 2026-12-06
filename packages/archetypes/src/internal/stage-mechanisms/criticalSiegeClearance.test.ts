import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { criticalSiegeClearance } from "./criticalSiegeClearance";

/** The critical angles of c·cos θ + s·sin θ over [first, last] in degrees. */
function critical(cosine: number, sine: number, first: number, last: number): number[] {
  const angles: Set<number> = new Set();
  criticalSiegeClearance(angles, cosine, sine, first, last);
  return [...angles];
}

test("adds the angle where c·cos θ + s·sin θ is least: atan2(s, c) + 180 degrees", (): void => {
  assert.deepEqual(critical(1, 0, 0, 360), [180]);
  assert.deepEqual(critical(0, 1, 0, 360), [270]);
  // (c, s) = (-1, 0) is least at 360, the same turn as 0.
  assert.deepEqual(critical(-1, 0, 0, 90), [0]);
});

test("finds the stationary angle on a later turn and nothing outside the domain", (): void => {
  assert.deepEqual(critical(1, 0, 500, 600), [540]);
  assert.deepEqual(critical(1, 0, 370, 400), []);
  assert.deepEqual(critical(1, 0, 0, 179), []);
  assert.deepEqual(critical(1, 0, 180, 180), [180]);
});
