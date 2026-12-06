import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSphericalBoxMiss } from "./prepareSphericalBoxMiss";

const R: number = Math.PI / 180;

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `received ${actual}, expected ${expected}`);
}

describe("prepareSphericalBoxMiss", () => {
  test("measures the miss of the middle angle asin(-x) outside its band", () => {
    const miss = prepareSphericalBoxMiss([-30, 30], null);
    assert.equal(miss(-Math.sin(10 * R), 0, 1), 0);
    near(miss(-Math.sin(50 * R), 0, 1), 20);
    near(miss(Math.sin(40 * R), 0, 1), 10);
  });

  test("measures the band alone inside the outer meridians", () => {
    // atan2(y, z) = 45 lies within the meridians [0, 90].
    const miss = prepareSphericalBoxMiss([-30, 30], [0, 90]);
    near(miss(-Math.sin(50 * R), Math.cos(50 * R) * Math.SQRT1_2, Math.cos(50 * R) * Math.SQRT1_2), 20);
  });

  test("measures the angle to the nearer meridian outside the outer range", () => {
    const miss = prepareSphericalBoxMiss([-30, 30], [0, 90]);
    // 10 degrees past the 0 meridian, on the equator.
    near(miss(0, -Math.sin(10 * R), Math.cos(10 * R)), 10);
    // Straight along -y, a quarter turn from both meridians.
    near(miss(0, -1, 0), 90);
  });

  test("measures the angle to the band's corner when the meridian's nearest point leaves the band", () => {
    const miss = prepareSphericalBoxMiss([-30, 30], [0, 90]);
    // 10 degrees past the 0 meridian at a middle angle of 60: the corner (30, 0) is the nearest point.
    const x: number = -Math.sin(60 * R);
    const y: number = -Math.cos(60 * R) * Math.sin(10 * R);
    const z: number = Math.cos(60 * R) * Math.cos(10 * R);
    const cosine: number = -x * Math.sin(30 * R) + z * Math.cos(30 * R);
    near(miss(x, y, z), Math.acos(cosine) / R);
  });
});
