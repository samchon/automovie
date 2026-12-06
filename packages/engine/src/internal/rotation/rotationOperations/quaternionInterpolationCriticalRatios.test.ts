import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { quaternionInterpolationCriticalRatios } from "./quaternionInterpolationCriticalRatios";

describe("quaternionInterpolationCriticalRatios", () => {
  test("finds a slerp component extremum inside the interval", () => {
    // Orthogonal endpoints: x(t) = sqrt 1/2 (cos(t pi/2) + sin(t pi/2)) peaks at t = 1/2;
    // y peaks at 3/2 and z, w stay zero.
    const ratios: number[] = quaternionInterpolationCriticalRatios(
      { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0, w: 0 },
      { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0, w: 0 },
    );
    assert.equal(ratios.length, 1);
    assert.ok(Math.abs(ratios[0]! - 0.5) <= 1e-15, `${ratios[0]}`);
  });

  test("interpolates the shorter arc to a negated endpoint", () => {
    // The dot 2^-14 - 1 is negative, so the second endpoint flips to (d, 0, 0, 1).
    const d: number = 2 ** -7;
    assert.deepEqual(
      quaternionInterpolationCriticalRatios({ x: -d, y: 0, z: 0, w: 1 }, { x: -d, y: 0, z: 0, w: -1 }),
      [0.5],
    );
  });

  test("reports a repeated ratio once", () => {
    // x and z follow the same curve and peak together at t = 1/2.
    const ratios: number[] = quaternionInterpolationCriticalRatios(
      { x: 0.5, y: -0.5, z: 0.5, w: -0.5 },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
    );
    assert.equal(ratios.length, 1);
    assert.ok(Math.abs(ratios[0]! - 0.5) <= 1e-15, `${ratios[0]}`);
  });

  test("finds a normalized-lerp extremum for near endpoints", () => {
    // d = 2^-7: the dot 1 - 2^-14 exceeds 0.9995, and the normalized w
    // component 1 / sqrt(1 + x^2) peaks where x = 0, at t = 1/2. Every term is dyadic.
    const d: number = 2 ** -7;
    assert.deepEqual(
      quaternionInterpolationCriticalRatios({ x: -d, y: 0, z: 0, w: 1 }, { x: d, y: 0, z: 0, w: 1 }),
      [0.5],
    );
  });

  test("finds nothing between identical endpoints", () => {
    const q = { x: 0, y: 0, z: 0, w: 1 };
    assert.deepEqual(quaternionInterpolationCriticalRatios(q, q), []);
  });
});
