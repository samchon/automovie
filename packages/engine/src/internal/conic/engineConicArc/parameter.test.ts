import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { parameter } from "./parameter";

const E: number = Math.SQRT2 - 1;
// The rational quadratic from (a, 0) through (a, b) to (0, b), written by hand.
function at(a: number, b: number, w: number, t: number): [number, number] {
  const s: number = 1 - t;
  const D: number = s * s + 2 * w * t * s + t * t;
  return [(a * (s * s + 2 * w * t * s)) / D, (b * (2 * w * t * s + t * t)) / D];
}

test("maps the quarter's ends to 0 and 1 and a circle's diagonal to 1/2", (): void => {
  assert.equal(parameter(3, 2, E, 0), 0);
  assert.equal(parameter(3, 2, E, Math.PI / 2), 1);
  assert.ok(Math.abs(parameter(4, 4, 0.3, Math.PI / 4) - 0.5) < 1e-15);
});

test("returns the native parameter whose point lies on the phase's ray", (): void => {
  for (const [a, b, r] of [[3, 2, E], [1, 4, 0.2], [5, 5, 0.8]] as const)
    for (const phi of [0.05, 0.4, 0.9, 1.3, 1.55]) {
      const t: number = parameter(a, b, r, phi);
      const [x, y] = at(a, b, r / (1 - r), t);
      assert.ok(Math.abs(Math.atan2(y, x) - phi) < 1e-13, `${a} ${b} ${r} ${phi}`);
    }
});
