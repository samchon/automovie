import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamKnot } from "./humanSeamKnot";

describe("humanSeamKnot", () => {
  test("reads a uniform cubic B-spline's value and derivatives at a knot", () => {
    // The uniform cubic B-spline of x^2 at knot spacing h has the controls x_i^2 - h^2 / 3.
    const h: number = 2;
    const control = (x: number): number[] => [x * x - (h * h) / 3, 1];
    const [p, d1, d2] = humanSeamKnot(control(4), control(6), control(8), h);
    assert.ok(Math.abs(p[0]! - 36) < 1e-13);
    assert.equal(p[1], 1);
    assert.deepEqual(d1, [12, 0]);
    assert.ok(Math.abs(d2[0]! - 2) < 1e-14);
    assert.equal(d2[1], 0);
  });
});
