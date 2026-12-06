import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBilinearQuaternionSwivelRoots } from "./prepareBilinearQuaternionSwivelRoots";

describe("prepareBilinearQuaternionSwivelRoots", () => {
  const near = (actual: readonly number[] | "all" | null, expected: number[]) => {
    assert.ok(Array.isArray(actual));
    assert.equal(actual.length, expected.length);
    expected.forEach((value: number, index: number) =>
      assert.ok(Math.abs(actual[index]! - value) < 1e-12),
    );
  };

  test("proposes the two swivels where the rank form cos(psi) vanishes", () => {
    // Without coupling the adjugate is the identity: D(A cos t + B sin t)
    // = cos^2 t - sin^2 t = cos psi.
    near(prepareBilinearQuaternionSwivelRoots(0)([1, 0, 0, 1], [0, 1, 1, 0]), [
      -90, 90,
    ]);
  });

  test("undoes the Gram coupling before reading the rank form", () => {
    // a = G (1, 0, 0, 1) and b = G (0, 1, 1, 0) at c = 1/2, with the Gram
    // matrix's (0,3) entry -c and (1,2) entry c, carry the same roots.
    near(
      prepareBilinearQuaternionSwivelRoots(0.5)([0.5, 0, 0, 0.5], [0, 1.5, 1.5, 0]),
      [-90, 90],
    );
  });

  test("returns no swivel for a rank form separated from zero", () => {
    // cos^2 t + sin^2 t = 1.
    assert.deepEqual(
      prepareBilinearQuaternionSwivelRoots(0)([1, 0, 0, 1], [0, 1, -1, 0]),
      [],
    );
  });

  test("reports every swivel for an exactly zero rank form", () => {
    assert.equal(
      prepareBilinearQuaternionSwivelRoots(0)([1, 0, 0, 0], [0, 0, 0, 0]),
      "all",
    );
  });

  test("refuses a tangent rank form", () => {
    // cos^2 t touches zero at psi = 180 without crossing it.
    assert.equal(
      prepareBilinearQuaternionSwivelRoots(0)([1, 0, 0, 1], [0, 0, 0, 0]),
      null,
    );
  });

  test("refuses zero inputs and coefficients lost to scaling", () => {
    const roots = prepareBilinearQuaternionSwivelRoots(0);
    assert.equal(roots([0, 0, 0, 0], [0, 0, 0, 0]), null);
    assert.equal(roots([2, Number.MIN_VALUE, 0, 0], [0, 0, 0, 0]), null);
  });

  test("refuses a singular or ill-conditioned Gram matrix", () => {
    assert.equal(
      prepareBilinearQuaternionSwivelRoots(1)([1, 0, 0, 1], [0, 1, 1, 0]),
      null,
    );
    assert.equal(
      prepareBilinearQuaternionSwivelRoots(1 - 2 ** -50)(
        [1, 0, 0, 1],
        [0, 1, 1, 0],
      ),
      null,
    );
  });
});
