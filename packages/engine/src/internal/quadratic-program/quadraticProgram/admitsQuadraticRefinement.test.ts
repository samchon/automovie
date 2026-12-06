import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitsQuadraticRefinement } from "./admitsQuadraticRefinement";

describe("admitsQuadraticRefinement", () => {
  const passing = { maximumViolation: 0.1, stationarityResidual: 0.1, complementarityResidual: 0.1 };

  test("admits residuals at the tolerance", () => {
    assert.equal(admitsQuadraticRefinement(passing, 0.1), true);
  });

  test("refuses when any residual exceeds it", () => {
    assert.equal(admitsQuadraticRefinement({ ...passing, maximumViolation: 0.2 }, 0.1), false);
    assert.equal(admitsQuadraticRefinement({ ...passing, stationarityResidual: 0.2 }, 0.1), false);
    assert.equal(admitsQuadraticRefinement({ ...passing, complementarityResidual: 0.2 }, 0.1), false);
  });
});
