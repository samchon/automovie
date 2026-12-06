import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { staggerShift } from "./staggerShift";

/** e0 (1 + r + r^2 + ...) summed until the terms vanish. */
function series(e0: number, e1: number): number {
  const r: number = e1 / e0;
  let sum: number = 0;
  let term: number = e0;
  while (Math.abs(term) > 1e-15) {
    sum += term;
    term *= r;
  }
  return sum;
}

test("extends a shrinking same-direction shift as its geometric series", () => {
  for (const [e0, e1] of [
    [1, 0.5],
    [1, 0.25],
    [-0.4, -0.1],
    [0.3, 0],
  ] as const) {
    const shift: IAutoMovieVector3 = staggerShift({ x: e0, y: 0, z: 0 }, { x: e1, y: 0, z: 0 });
    assert.ok(Math.abs(shift.x - series(e0, e1)) < 1e-12, `${e0}, ${e1}`);
  }
});

test("adds the two shifts when the second reverses or exceeds half the first", () => {
  for (const [e0, e1] of [
    [1, -0.5],
    [1, 0.6],
    [-0.2, 0.1],
    [0.1, 0.2],
  ] as const)
    assert.equal(
      staggerShift({ x: 0, y: 0, z: e0 }, { x: 0, y: 0, z: e1 }).z,
      e0 + e1,
      `${e0}, ${e1}`,
    );
});

test("adds the shifts when the first is negligible and drops the vertical", () => {
  const shift: IAutoMovieVector3 = staggerShift(
    { x: 1e-10, y: 3, z: 0.8 },
    { x: 0.3, y: -2, z: 0.4 },
  );
  assert.equal(shift.x, 1e-10 + 0.3);
  assert.equal(shift.y, 0);
  assert.equal(shift.z, 1.6);
});
