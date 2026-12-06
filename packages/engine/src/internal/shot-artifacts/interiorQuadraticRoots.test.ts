import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { interiorQuadraticRoots } from "./interiorQuadraticRoots";

function sorted(a: number, b: number, c: number): number[] {
  return interiorQuadraticRoots(a, b, c).sort((x: number, y: number): number => x - y);
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void => {
    assert.ok(Math.abs(value - expected[i]!) <= 1e-12, `${value} vs ${expected[i]}`);
  });
}

describe("interiorQuadraticRoots", (): void => {
  test("two interior roots of (t - 0.3)(t - 0.7)", (): void => {
    near(sorted(1, -1, 0.21), [0.3, 0.7]);
  });

  test("roots on or beyond the unit interval's ends are excluded", (): void => {
    assert.deepEqual(sorted(1, -5, 6), []);
    assert.deepEqual(sorted(1, -1, 0), []);
    near(sorted(-12, 16, -4), [1 / 3]);
  });

  test("a double root is reported once", (): void => {
    assert.deepEqual(sorted(1, -1, 0.25), [0.5]);
  });

  test("degenerate leading coefficients fall back to the linear root or none", (): void => {
    assert.deepEqual(sorted(0, 2, -1), [0.5]);
    assert.deepEqual(sorted(0, 0, 1), []);
    assert.deepEqual(sorted(0, 0, 0), []);
  });

  test("a negative discriminant has no real root", (): void => {
    assert.deepEqual(sorted(1, 0, 1), []);
  });

  test("coefficients near underflow keep their roots through normalization", (): void => {
    near(sorted(1e-300, -1e-300, 0.21e-300), [0.3, 0.7]);
  });
});
