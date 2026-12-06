import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { bracketedRoot } from "./bracketedRoot";

describe("bracketedRoot", () => {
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
