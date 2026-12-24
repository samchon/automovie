import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { rootsViewPolynomial } from "./rootsViewPolynomial";

describe("rootsViewPolynomial", () => {
  test("finds the interior roots of a quadratic", () => {
    // (t - 1/4)(t - 3/4) = t^2 - t + 3/16.
    const roots: number[] = rootsViewPolynomial([3 / 16, -1, 1]);
    assert.equal(roots.length, 2);
    assert.ok(Math.abs(roots[0]! - 0.25) <= 1e-15);
    assert.ok(Math.abs(roots[1]! - 0.75) <= 1e-15);
  });

  test("solves a line directly", () => {
    assert.deepEqual(rootsViewPolynomial([-0.25, 1]), [0.25]);
    assert.deepEqual(rootsViewPolynomial([0.25, 1]), []);
  });

  test("returns no root for the zero polynomial or a constant", () => {
    assert.deepEqual(rootsViewPolynomial([0, 0, 0]), []);
    assert.deepEqual(rootsViewPolynomial([4, 0]), []);
  });

  test("finds the roots of a degree above nine", () => {
    // The Chebyshev polynomial of degree twelve, by its recurrence, read at 2t - 1.
    let before: number[] = [1];
    let last: number[] = [-1, 2];
    for (let degree: number = 2; degree <= 12; degree++) {
      const next: number[] = new Array<number>(degree + 1).fill(0);
      last.forEach((value: number, i: number): void => {
        next[i]! -= 2 * value;
        next[i + 1]! += 4 * value;
      });
      before.forEach((value: number, i: number): void => {
        next[i]! -= value;
      });
      before = last;
      last = next;
    }
    const roots: number[] = rootsViewPolynomial(last);
    assert.equal(roots.length, 12);
    for (const [k, root] of roots.entries())
      assert.ok(Math.abs(root - (1 - Math.cos(((2 * k + 1) * Math.PI) / 24)) / 2) <= 1e-7);
  });
});
