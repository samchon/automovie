import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureQuadraticRefinementResiduals } from "./measureQuadraticRefinementResiduals";

describe("measureQuadraticRefinementResiduals", () => {
  test("takes the largest violation, gradient entry and complementarity", () => {
    // x = 1. Row 0: x in [2, 4], short by 1, y = −1/4 gives |−1/4 · (1 − 2)|.
    // Row 1: 2x <= 1/2, over by 3/2, y = 0. Gradient 1 − 1/4 = 3/4.
    assert.deepEqual(
      measureQuadraticRefinementResiduals(
        {
          diagonal: [1],
          linear: [0],
          rows: [
            { indices: [0], weights: [1], lower: 2, upper: 4 },
            { indices: [0], weights: [2], lower: null, upper: 0.5 },
          ],
        },
        [1],
        [-0.25, 0],
      ),
      { maximumViolation: 1.5, stationarityResidual: 0.75, complementarityResidual: 0.25 },
    );
  });

  test("reads zero residuals at an unconstrained minimizer", () => {
    assert.deepEqual(measureQuadraticRefinementResiduals({ diagonal: [1], linear: [-1], rows: [] }, [1], []), {
      maximumViolation: 0,
      stationarityResidual: 0,
      complementarityResidual: 0,
    });
  });
});
