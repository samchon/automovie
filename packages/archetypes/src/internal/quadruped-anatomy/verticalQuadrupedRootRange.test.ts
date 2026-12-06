import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { verticalQuadrupedRootRange } from "./verticalQuadrupedRootRange";

describe("verticalQuadrupedRootRange", (): void => {
  test("is the right triangle's vertical leg", (): void => {
    assert.ok(Math.abs(verticalQuadrupedRootRange(5, 3) - 4) < 1e-15);
    assert.equal(verticalQuadrupedRootRange(5, 0), 5);
    assert.equal(verticalQuadrupedRootRange(5, 5), 0);
  });

  test("keeps a radius whose square overflows", (): void => {
    // 1e200² is infinite, but the factored form stays finite.
    assert.ok(Math.abs(verticalQuadrupedRootRange(5e200, 3e200) / 4e200 - 1) < 1e-15);
  });
});
