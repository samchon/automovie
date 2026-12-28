import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { powBinary64 } from "../binary64/binary64Operations";
import { writeInteriorQuadraticRoots } from "../cubic-piece/writeInteriorQuadraticRoots";
import { quadraticRoots } from "./quadraticRoots";

function sorted(a: number, b: number, c: number): number[] {
  return quadraticRoots(a, b, c).sort((x: number, y: number): number => x - y);
}

describe("quadraticRoots", (): void => {
  test("keeps small roots when the leading coefficient and the linear term span binary64", () => {
    const out = new Float64Array(2);
    for (const b of [2 ** 500, -(2 ** 500), Number.MAX_VALUE]) {
      const a = Number.MIN_VALUE;
      const c = -b / 2;
      assert.deepEqual(quadraticRoots(a, b, c), [b > 0 ? -Infinity : Infinity, 0.5]);
      assert.equal(writeInteriorQuadraticRoots(a, b, c, out), 1);
      assert.equal(out[0], 0.5);
    }
    // The extreme pair of coefficients also has a representable nonzero square root.
    const root = 2 ** -1037;
    assert.deepEqual(sorted(2 ** 1000, 0, -Number.MIN_VALUE), [-root, root]);
  });

  test("finds both roots of a factored quadratic exactly", (): void => {
    // (t - 2)(t - 3) = t^2 - 5t + 6; (2t + 1)(t - 4) = 2t^2 - 7t - 4.
    assert.deepEqual(sorted(1, -5, 6), [2, 3]);
    assert.deepEqual(sorted(2, -7, -4), [-0.5, 4]);
  });

  test("reports a double root once, at -b / 2a", (): void => {
    // (t - 0.5)^2 = t^2 - t + 0.25 and 4(t + 1.5)^2 = 4t^2 + 12t + 9.
    assert.deepEqual(quadraticRoots(1, -1, 0.25), [0.5]);
    assert.deepEqual(quadraticRoots(4, 12, 9), [-1.5]);
  });

  test("has no real root below a zero discriminant", (): void => {
    assert.deepEqual(quadraticRoots(1, 0, 1), []);
    assert.deepEqual(quadraticRoots(-2, 1, -1), []);
  });

  test("falls back to the linear root, and to none for a constant", (): void => {
    assert.deepEqual(quadraticRoots(0, 2, -1), [0.5]);
    assert.deepEqual(quadraticRoots(0, 0, 3), []);
    assert.deepEqual(quadraticRoots(0, 0, 0), []);
  });

  test("keeps the small root of a widely separated pair free of cancellation", (): void => {
    // t^2 - 1e8 t + 1: the roots are 1e8 - 1e-8 and 1e-8 to double precision.
    // The textbook (-b - sqrt(D)) / 2a loses every digit of the small root.
    const [small, large] = sorted(1, -1e8, 1);
    assert.ok(Math.abs(small! - 1e-8) <= 1e-8 * 1e-15);
    assert.ok(Math.abs(large! - 1e8) <= 1e8 * 1e-15);
    const textbook: number = (1e8 - Math.sqrt(1e16 - 4)) / 2;
    assert.ok(Math.abs(textbook - 1e-8) > 1e-9);
  });

  test("satisfies the polynomial at each root, for either sign of b", (): void => {
    const rows: readonly (readonly [number, number, number])[] = [
      [3, 7, -11],
      [-0.25, 9.81, 2],
      [1e-3, -4, 0.5],
    ];
    for (const [a, b, c] of rows) {
      const roots: number[] = quadraticRoots(a, b, c);
      assert.equal(roots.length, 2);
      for (const t of roots) {
        const scale: number = Math.abs(a * t * t) + Math.abs(b * t) + Math.abs(c);
        assert.ok(Math.abs(a * t * t + b * t + c) <= scale * 1e-14);
      }
      // Vieta: the product of the roots is c / a.
      assert.ok(Math.abs(roots[0]! * roots[1]! - c / a) <= Math.abs(c / a) * 1e-14);
    }
  });

  test("preserves exact roots at extreme binary64 coefficient scales and 1-ULP near double roots", (): void => {
    for (const scale of [2 ** 600, 2 ** -600]) {
      assert.deepEqual(sorted(1 * scale, -3 * scale, 2 * scale), [1, 2]);
    }
    // Double root at t = 1: t^2 - 2t + 1. Perturb c by 1 ULP below and above.
    const u: number = Number.EPSILON;
    assert.deepEqual(quadraticRoots(1, -2, 1), [1]);
    assert.deepEqual(quadraticRoots(1, -2, 1 + u), []);
    const split: number[] = sorted(1, -2, 1 - u);
    assert.equal(split.length, 2);
    assert.ok(split[0]! < 1 && split[1]! > 1);
  });

  test("extracts IEEE exponent bits accurately across subnormals, equal-magnitude leading terms, and wide ratios", (): void => {
    // Subnormal coefficients (biased exponent === 0 -> -1074) and tiny normal scales.
    for (const scale of [
      Number.MIN_VALUE * 64,
      powBinary64(2, -1022),
      powBinary64(2, -1050),
      powBinary64(2, 900),
    ]) {
      assert.deepEqual(sorted(1 * scale, -3 * scale, 2 * scale), [1, 2]);
      // Leading coefficient has largest magnitude (`absA === maxMag` reuses first exponent).
      assert.deepEqual(sorted(4 * scale, -3 * scale, -1 * scale), [-0.25, 1]);
    }
    // Wide coefficient ratio where `a` is far smaller than `b` (`shift = aExp + 900`).
    const tinyA: number = powBinary64(2, -950);
    const roots: number[] = sorted(tinyA, -1, 0);
    assert.equal(roots.length, 2);
    assert.equal(roots[0], 0);
    assert.equal(roots[1], powBinary64(2, 950));
  });
});
