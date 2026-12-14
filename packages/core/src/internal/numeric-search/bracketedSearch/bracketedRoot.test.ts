import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { bracketedRoot } from "./bracketedRoot";

describe("bracketedRoot", () => {
  test("reads only the two ends when one of them is the root", () => {
    const seen: number[] = [];
    assert.equal(bracketedRoot((x: number): number => (seen.push(x), x - 3), 3, 5, 1e-9), 3);
    assert.equal(bracketedRoot((x: number): number => (seen.push(x), x - 3), 1, 3, 1e-9), 3);
    assert.deepEqual(seen, [3, 5, 1, 3]);
  });

  test("converges on transcendental, steep and reversed brackets", () => {
    assert.ok(Math.abs(bracketedRoot((x: number): number => Math.cos(x) - x, 0, 1, 1e-12) - 0.7390851332151607) <= 1e-12);
    // A steep-and-flat reading keeps the interpolation step inside the bracket.
    assert.ok(Math.abs(bracketedRoot((x: number): number => Math.exp(8 * x) - 2, -1, 1, 1e-12) - Math.LN2 / 8) <= 1e-11);
    assert.ok(Math.abs(bracketedRoot((x: number): number => x * x - 2, 2, 0, 1e-12) - Math.SQRT2) <= 1e-11);
    let reads: number = 0;
    const root: number = bracketedRoot((x: number): number => (reads++, x ** 3 - 2 * x - 5), 2, 3, 1e-12);
    assert.ok(Math.abs(root ** 3 - 2 * root - 5) <= 1e-11 && reads < 20, `${reads}`);
    assert.throws(() => bracketedRoot((x: number): number => x * x - 2, 2, 3, 1e-12));
  });

  test("finds √2 in fewer reads than bisection needs for the same width", () => {
    let reads: number = 0;
    const root: number = bracketedRoot(
      (x: number): number => (++reads, x * x - 2),
      0,
      2,
      1e-12,
    );
    assert.ok(Math.abs(root - Math.SQRT2) <= 1e-12, `${root}`);
    // Bisection halves 2 to 1e-12 in ceil(log2(2e12)) = 41 reads, plus the ends.
    assert.ok(reads < 43, `${reads}`);
  });

  test("returns an end whose reading is zero", () => {
    assert.equal(bracketedRoot((x: number): number => x - 1, 1, 4, 1e-9), 1);
    assert.equal(bracketedRoot((x: number): number => x - 4, 1, 4, 1e-9), 4);
  });

  test("throws for ends of one sign, a nonpositive tolerance or a spent limit", () => {
    assert.throws(() => bracketedRoot((x: number): number => x * x + 1, -1, 1, 1e-9));
    assert.throws(() => bracketedRoot((x: number): number => x, -1, 1, 0));
    assert.throws(
      () => bracketedRoot((x: number): number => x * x * x - 0.3, 0, 1, 1e-15, 1),
      /requested width/,
    );
  });
});
