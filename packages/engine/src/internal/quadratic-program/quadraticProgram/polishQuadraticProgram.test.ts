import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureQuadraticRefinementResiduals } from "./measureQuadraticRefinementResiduals";
import { polishQuadraticProgram } from "./polishQuadraticProgram";
import { readQuadraticRefinementComplementarity } from "./readQuadraticRefinementComplementarity";
import { readQuadraticRefinementGradient } from "./readQuadraticRefinementGradient";
import { readQuadraticRefinementIntervals } from "./readQuadraticRefinementIntervals";

describe("polishQuadraticProgram", () => {
  // min x^2 - 4 x subject to x <= 1: x = 1 with -4 + 2 x + y = 0, so y = 2.
  const input = {
    diagonal: [2],
    linear: [-4],
    rows: [{ indices: [0], weights: [1], lower: null, upper: 1 }],
  };
  const polish = (dual: number[], maximumRefinements: number) =>
    polishQuadraticProgram(
      input,
      {
        status: 1,
        iterations: 7,
        primalResidual: 0,
        dualResidual: 0,
        objective: -3,
        dualObjective: -3,
        primal: [1],
        dual,
        maximumViolation: 0,
        stationarityResidual: 0,
      },
      { tolerance: 1e-9, maximumRefinements },
      readQuadraticRefinementIntervals(input),
      (primal: readonly number[], values: readonly number[]): number => {
        const reading = measureQuadraticRefinementResiduals(input, primal, values);
        return Math.max(
          reading.maximumViolation,
          reading.stationarityResidual,
          reading.complementarityResidual,
        );
      },
      (primal: readonly number[], values: readonly number[]): number[] =>
        readQuadraticRefinementGradient(input, primal, values),
      (row: number, value: number, multiplier: number): number =>
        readQuadraticRefinementComplementarity(input.rows[row]!, value, multiplier),
      true,
    );

  test("minimizes stationarity over the dual at a fixed admitted primal", () => {
    // One exact coordinate step takes y = 3/2 to y = 2.
    const result = polish([1.5], 10);
    assert.equal(result.method, "fixed-primal-dual");
    assert.deepEqual(result.primal, [1]);
    assert.ok(Math.abs(result.dual[0]! - 2) <= 1e-12);
    assert.ok(result.iterations >= 1 && result.iterations <= 10);
    assert.ok(result.dualPasses >= 1);
  });

  test("spends no more than the caller's budget", () => {
    const result = polish([1.5], 1);
    assert.ok(result.iterations <= 1);
  });
});
