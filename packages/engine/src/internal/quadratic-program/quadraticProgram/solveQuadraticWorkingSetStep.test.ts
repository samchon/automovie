import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { solveQuadraticWorkingSetStep } from "./solveQuadraticWorkingSetStep";

describe("solveQuadraticWorkingSetStep", () => {
  const near = (actual: readonly number[] | null, expected: readonly number[]) => {
    assert.ok(actual !== null);
    assert.equal(actual.length, expected.length);
    expected.forEach((value: number, index: number) =>
      assert.ok(Math.abs(actual[index]! - value) < 1e-12),
    );
  };
  const line = { indices: [0, 1], weights: [1, 1], lower: 2, upper: 2 };

  test("minimizes on the working line from the preceding point's projection", () => {
    // min x^2 + y^2 on x + y = 2 is (1, 1); (3, -1) already lies on the
    // line, so it is the affine origin. Stationarity 2 (1, 1) + y (1, 1) = 0
    // gives y = -2.
    const step = solveQuadraticWorkingSetStep([2, 2], [0, 0], [line], [2], [false], [3, -1]);
    assert.equal(step.refusal, null);
    near(step.origin, [3, -1]);
    near(step.primal, [1, 1]);
    near(step.dual, [-2]);
    // At the origin the gradient (6, -2) leaves the normal component 2 (1, 1).
    near(step.normalDual, [-2]);
  });

  test("keeps a flat coordinate without a linear term", () => {
    // x^2 - 4 x is least at 2; y carries no objective and keeps 7.
    const step = solveQuadraticWorkingSetStep([2, 0], [-4, 0], [], [], [], [0, 7]);
    near(step.primal, [2, 7]);
    assert.deepEqual(step.dual, []);
    assert.equal(step.flatDirection, null);
  });

  test("returns a flat descent direction instead of a primal", () => {
    const step = solveQuadraticWorkingSetStep([0, 0], [1, 0], [], [], [], [0, 0]);
    assert.equal(step.primal, null);
    assert.ok(step.flatDirection !== null);
    assert.deepEqual(
      step.flatDirection.map((value: number) => value + 0),
      [-1, 0],
    );
  });

  test("passes a basis refusal through", () => {
    const step = solveQuadraticWorkingSetStep([2, 2], [0, 0], [line], [2, 2], [false], [0, 0]);
    assert.equal(step.refusal, "working-basis-endpoints-incomplete");
    assert.equal(step.primal, null);
  });
});
