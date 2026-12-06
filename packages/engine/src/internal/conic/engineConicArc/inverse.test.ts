import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { inverse } from "./inverse";

const E: number = Math.SQRT2 - 1;
// The rational quadratic from (a, 0) through (a, b) to (0, b), written by hand.
function at(a: number, b: number, w: number, t: number): [number, number] {
  const s: number = 1 - t;
  const D: number = s * s + 2 * w * t * s + t * t;
  return [(a * (s * s + 2 * w * t * s)) / D, (b * (2 * w * t * s + t * t)) / D];
}

test("refuses a phase outside the quarter", (): void => {
  assert.equal(inverse(3, 2, E, -1e-9), null);
  assert.equal(inverse(3, 2, E, Math.PI / 2 + 1e-9), null);
});

test("selects the nearer end and normalizes its extents", (): void => {
  assert.deepEqual(inverse(3, 2, E, 0), { t: 0, reverse: false, first: 3, second: 2, scale: 3, x: 1, y: 2 / 3, w: E / (1 - E) });
  const last = inverse(3, 2, E, Math.PI / 2)!;
  assert.equal(last.t, 0);
  assert.equal(last.reverse, true);
  assert.equal(last.first, 2);
});

test("inverts a phase to the native parameter of the point on its ray", (): void => {
  for (const phi of [0.1, 0.5, 0.8, 1.2, 1.5]) {
    const found = inverse(3, 2, E, phi)!;
    // Reflected at the second end: measure the angle from the swapped chart.
    const [x, y] = at(found.first, found.second, found.w, found.t);
    const angle: number = found.reverse ? Math.PI / 2 - Math.atan2(y, x) : Math.atan2(y, x);
    assert.ok(found.t <= 0.5);
    assert.ok(Math.abs(angle - phi) < 1e-14, `${phi}: ${angle}`);
    assert.equal(found.reverse, 3 * Math.sin(phi) > 2 * Math.cos(phi));
  }
});
