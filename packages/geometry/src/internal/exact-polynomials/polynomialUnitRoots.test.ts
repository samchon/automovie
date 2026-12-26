import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import { polynomialUnitRoots } from "./polynomialUnitRoots";

/** Evaluations of a polynomial, by its degree. */
const READS: number[] = vi.hoisted(() => []);
vi.mock(import("./horner"), async (load) => {
  const { horner } = await load();
  return {
    horner(coefficients: readonly number[], degree: number, x: number): number {
      READS[degree] = (READS[degree] ?? 0) + 1;
      return horner(coefficients, degree, x);
    },
  };
});

const near = (actual: readonly number[], expected: readonly number[], error: number = 1e-15): void => {
  assert.equal(actual.length, expected.length, `${actual}`);
  actual.forEach((v: number, i: number): void =>
    assert.ok(Math.abs(v - expected[i]!) <= error, `${v} vs ${expected[i]}`),
  );
};

describe("polynomialUnitRoots", () => {
  test("skips the unused floating cuts when the endpoint needs exact isolation", () => {
    // x(1 - x)^3(4x - 1)^2 has a simple, double and triple root.
    const coefficients: number[] = [0, 1, -11, 43, -73, 56, -16];
    let reads: number = 0;
    Object.defineProperty(coefficients, 0, {
      get(): number {
        ++reads;
        return 0;
      },
    });
    near(polynomialUnitRoots(coefficients), [0, 0.25, 1]);
    // Scaling, normalization and the exact input copy need at most one
    // read each. No floating cut should ask for the constant again.
    assert.ok(reads <= 3);
    near(polynomialUnitRoots([1 + Number.EPSILON, -1]), []);
    near(polynomialUnitRoots([1 - Number.EPSILON, -1]), [1 - Number.EPSILON]);
  });

  test("keeps a tangency single at extreme coefficient scales", () => {
    // (1 - 5x)^2 has a double root at 1/5 whatever power of two multiplies it.
    for (const scale of [2 ** -500, 2 ** 500]) {
      const tangent: number[] = polynomialUnitRoots([scale, -10 * scale, 25 * scale]);
      assert.equal(tangent.length, 1);
      assert.ok(Math.abs(tangent[0]! - 0.2) <= 1e-12);
    }
  });

  test("separates two roots 2^-22 apart and finds none just above the tangency", () => {
    const shift: number = 2 ** -23;
    // 25x^2 - 10x + 1 - shift^2 = (5x - 1 - shift)(5x - 1 + shift).
    const split: number[] = polynomialUnitRoots([1 - shift ** 2, -10, 25]);
    assert.equal(split.length, 2);
    assert.ok(Math.abs(split[0]! - (1 - shift) / 5) <= 1e-12 && Math.abs(split[1]! - (1 + shift) / 5) <= 1e-12);
    assert.deepEqual(polynomialUnitRoots([1 + shift ** 2, -10, 25]), []);
  });

  test("finds the half of a linear and of a pure quadratic", () => {
    for (const coefficients of [[-1, 2], [-0.25, 0, 1]]) {
      const roots: number[] = polynomialUnitRoots(coefficients);
      assert.equal(roots.length, 1);
      assert.ok(Math.abs(roots[0]! - 0.5) <= 1e-12);
    }
    assert.deepEqual(polynomialUnitRoots([0, 0, 0]), []);
  });

  test("finds two simple roots", () => {
    // (x - 1/4)(x - 3/4) = x^2 - x + 3/16.
    near(polynomialUnitRoots([3 / 16, -1, 1]), [0.25, 0.75]);
  });

  test("reports roots at both ends of the interval", () => {
    // x(x - 1/2) and x - 1.
    near(polynomialUnitRoots([0, -0.5, 1]), [0, 0.5]);
    near(polynomialUnitRoots([-1, 1]), [1]);
  });

  test("reports a double root once", () => {
    // (x - 1/2)^2 only touches zero, so no sign changes around it.
    near(polynomialUnitRoots([0.25, -1, 1]), [0.5]);
  });

  test("returns no root for a constant or a root outside [0, 1]", () => {
    assert.deepEqual(polynomialUnitRoots([3]), []);
    assert.deepEqual(polynomialUnitRoots([0, 0]), []);
    assert.deepEqual(polynomialUnitRoots([2, -1]), []);
  });

  test("divides a cubic and a quartic at stationary points that no iteration below a cubic finds", () => {
    // (5x - 1)(5x - 2)(5x - 4) is stationary at (7 - √7) / 15 and (7 + √7) / 15.
    const cubic: readonly number[] = [-8, 70, -175, 125];
    // The slope at a root is at least 1/125 of the greatest coefficient, so the rounding of
    // Horner's rule, at most 90 units of 2^-52 of it, moves a root by less than 3e-12.
    const error: number = 3e-12;
    READS.length = 0;
    near(polynomialUnitRoots(cubic), [0.2, 0.4, 0.8], error);
    // The steps toward a root of the cubic read its derivative. Nothing reads the second one.
    assert.equal(READS[1], undefined);
    assert.ok(READS[2]! < READS[3]!);
    READS.length = 0;
    // The same cubic times (5x - 3).
    near(polynomialUnitRoots([24, -250, 875, -1250, 625]), [0.2, 0.4, 0.6, 0.8], error);
    assert.equal(READS[1], undefined);
  });

  test("ignores trailing zero coefficients", () => {
    near(polynomialUnitRoots([-0.25, 1, 0, 0]), [0.25]);
  });
});
