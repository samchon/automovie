import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { velocity } from "./velocity";

// The rational quadratic from (a, 0) through (a, b) to (0, b), written by hand.
function at(a: number, b: number, w: number, t: number): [number, number] {
  const s: number = 1 - t;
  const D: number = s * s + 2 * w * t * s + t * t;
  return [(a * (s * s + 2 * w * t * s)) / D, (b * (2 * w * t * s + t * t)) / D];
}

test("reads the velocity magnitudes 2bw at the first end and 2aw at the last", (): void => {
  assert.deepEqual(velocity(NUMBER, 3, 2, 0.7, 0), [0, 2 * 2 * 0.7]);
  assert.deepEqual(velocity(NUMBER, 3, 2, 0.7, 1), [2 * 3 * 0.7, 0]);
});

test("matches the central difference of the rational point", (): void => {
  const h: number = 1e-6;
  for (const [a, b, w] of [[3, 2, Math.SQRT1_2], [1, 5, 0.3], [4, 4, 2]] as const)
    for (const t of [0.1, 0.5, 0.83]) {
      const [x0, y0] = at(a, b, w, t - h);
      const [x1, y1] = at(a, b, w, t + h);
      const [vx, vy] = velocity(NUMBER, a, b, w, t);
      assert.ok(Math.abs(vx - -(x1 - x0) / (2 * h)) < 1e-7 * a, `x ${a} ${b} ${w} ${t}`);
      assert.ok(Math.abs(vy - (y1 - y0) / (2 * h)) < 1e-7 * b, `y ${a} ${b} ${w} ${t}`);
    }
});
