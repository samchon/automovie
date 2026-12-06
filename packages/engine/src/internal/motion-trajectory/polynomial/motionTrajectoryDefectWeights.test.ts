import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { motionTrajectoryDefectWeights } from "./motionTrajectoryDefectWeights";

describe("motionTrajectoryDefectWeights", (): void => {
  test("are the derivatives of u^2 (1 - u)^2 and u^3 (1 - u)^2", (): void => {
    // d/du u^2 (1-u)^2 = 2u (1-u)(1-2u); d/du u^3 (1-u)^2 = u^2 (1-u)(3-5u).
    for (const u of [0, 0.25, 0.5, 0.86, 1]) {
      const [first, second] = motionTrajectoryDefectWeights(u);
      assert.ok(Math.abs(first - 2 * u * (1 - u) * (1 - 2 * u)) <= 1e-15);
      assert.ok(Math.abs(second - u * u * (1 - u) * (3 - 5 * u)) <= 1e-15);
    }
  });

  test("vanish at both ends, where the basis functions are stationary", (): void => {
    assert.deepEqual(motionTrajectoryDefectWeights(0), [0, 0]);
    assert.deepEqual(motionTrajectoryDefectWeights(1), [0, 0]);
  });
});
