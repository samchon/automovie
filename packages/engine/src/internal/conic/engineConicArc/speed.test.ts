import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { speed } from "./speed";

const E: number = Math.SQRT2 - 1;
// The rational quadratic from (a, 0) through (a, b) to (0, b), written by hand.
function at(a: number, b: number, w: number, t: number): [number, number] {
  const s: number = 1 - t;
  const D: number = s * s + 2 * w * t * s + t * t;
  return [(a * (s * s + 2 * w * t * s)) / D, (b * (2 * w * t * s + t * t)) / D];
}

test("reads 2bw at the first end and 2aw at the last", (): void => {
  const w: number = E / (1 - E);
  assert.ok(Math.abs(speed(3, 2, E, 0) - 4 * w) < 1e-15);
  assert.ok(Math.abs(speed(3, 2, E, 1) - 6 * w) < 1e-15);
});

test("matches the central difference of the rational point", (): void => {
  const h: number = 1e-6;
  for (const t of [0.15, 0.5, 0.85]) {
    const [x0, y0] = at(3, 2, Math.SQRT1_2, t - h);
    const [x1, y1] = at(3, 2, Math.SQRT1_2, t + h);
    assert.ok(Math.abs(speed(3, 2, E, t) - Math.hypot(x1 - x0, y1 - y0) / (2 * h)) < 1e-7, `${t}`);
  }
});
