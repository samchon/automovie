import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureQuadraticProgramResult } from "./measureQuadraticProgramResult";

describe("measureQuadraticProgramResult", () => {
  const input = {
    diagonal: [2],
    linear: [1],
    rows: [{ indices: [0], weights: [1], lower: 0, upper: 1 }],
  };
  const result = {
    status: 1,
    iterations: 4,
    primalResidual: 0,
    dualResidual: 0,
    objective: 0,
    dualObjective: 0,
    primal: [3],
    dual: [-7],
  };

  test("reads the worst row violation and the stationarity residual", () => {
    // x = 3 exceeds the upper end 1 by 2 and the lower end 0 by -3;
    // q + P x + A' y = 1 + 6 - 7 = 0.
    const measured = measureQuadraticProgramResult(input, result);
    assert.equal(measured.maximumViolation, 2);
    assert.equal(measured.stationarityResidual, 0);
    assert.equal(measured.iterations, 4);
    assert.deepEqual(measured.primal, [3]);
  });

  test("measures rows against supplied live endpoints", () => {
    // Both ends become 3, which x = 3 meets; y = -6 leaves 1 + 6 - 6 = 1.
    const measured = measureQuadraticProgramResult(
      input,
      { ...result, dual: [-6] },
      [3],
    );
    assert.equal(measured.maximumViolation, 0);
    assert.equal(measured.stationarityResidual, 1);
  });

  test("keeps the compensated row value", () => {
    // (1 + 2^-30)^2 - 1 = 2^-29 + 2^-60 exceeds the upper end 1 by 2^-29 +
    // 2^-60, whose low term a rounded product drops.
    const v: number = 1 + 2 ** -30;
    const measured = measureQuadraticProgramResult(
      {
        diagonal: [0],
        linear: [0],
        rows: [{ indices: [0], weights: [v], lower: null, upper: 1 }],
      },
      { ...result, primal: [v], dual: [0] },
    );
    assert.equal(measured.maximumViolation, 2 ** -29 + 2 ** -60);
  });
});
