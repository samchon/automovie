import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { finiteBinary64Grid } from "./finiteBinary64Grid";

describe("finiteBinary64Grid", () => {
  test("places values on the finest exponent among the nonzero ones", () => {
    // 0.5 = 2^52 · 2^-53 sets the grid; 1 becomes 2^53 there and -3 becomes -3 · 2^53.
    assert.deepEqual(finiteBinary64Grid([1, 0.5, 0, -3]), [2n ** 53n, 2n ** 52n, 0n, -3n * 2n ** 53n]);
  });

  test("keeps exact ratios between the integers", () => {
    const [a, b] = finiteBinary64Grid([0.1, 0.2]);
    assert.equal(b, 2n * a!);
  });

  test("maps all zeros to zero", () => {
    assert.deepEqual(finiteBinary64Grid([0, -0]), [0n, 0n]);
  });
});
