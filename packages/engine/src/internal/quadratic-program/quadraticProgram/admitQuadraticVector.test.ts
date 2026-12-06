import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitQuadraticVector } from "./admitQuadraticVector";

describe("admitQuadraticVector", () => {
  test("admits a vector of the agreed length", () => {
    admitQuadraticVector([1, -2, 3], 3);
  });

  test("refuses a length mismatch", () => {
    assert.throws(() => admitQuadraticVector([1, 2], 3), /^Error: Quadratic vector dimensions must agree\.$/);
  });

  test("refuses a coefficient at the sentinel", () => {
    assert.throws(() => admitQuadraticVector([0, 1e30], 2), /smaller than 1e30/);
  });
});
