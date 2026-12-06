import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceQuadraticTask } from "./preparePhysicalBalanceQuadraticTask";

describe("preparePhysicalBalanceQuadraticTask", () => {
  test("puts the weight on its pair's diagonal and the weighted objective into the linear term", () => {
    const task = preparePhysicalBalanceQuadraticTask(2, 3);
    const out = task(
      {
        quadratic: Array.from({ length: 4 }, (): number[] => [0, 0, 0, 0]),
        linear: [1, 1, 1, 1],
      },
      { x: 0.5, y: -2 },
    );
    assert.deepEqual(out.quadratic, [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 3, 0],
      [0, 0, 0, 3],
    ]);
    assert.deepEqual(out.linear, [1, 1, 2.5, -5]);
  });
});
