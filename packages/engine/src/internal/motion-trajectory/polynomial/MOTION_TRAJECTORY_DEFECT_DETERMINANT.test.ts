import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { MOTION_TRAJECTORY_DEFECT_DETERMINANT } from "./MOTION_TRAJECTORY_DEFECT_DETERMINANT";
import { MOTION_TRAJECTORY_DEFECT_FIRST_WEIGHTS } from "./MOTION_TRAJECTORY_DEFECT_FIRST_WEIGHTS";
import { MOTION_TRAJECTORY_DEFECT_NODES } from "./MOTION_TRAJECTORY_DEFECT_NODES";
import { MOTION_TRAJECTORY_DEFECT_SECOND_WEIGHTS } from "./MOTION_TRAJECTORY_DEFECT_SECOND_WEIGHTS";

// d/du u^2 (1-u)^2 = 2u(1-u)(1-2u) and d/du u^3 (1-u)^2 = u^2 (1-u)(3-5u).
const weights = (u: number): [number, number] => [2 * u * (1 - u) * (1 - 2 * u), u * u * (1 - u) * (3 - 5 * u)];

describe("MOTION_TRAJECTORY_DEFECT_DETERMINANT", () => {
  test("weights each defect node by the two bubble derivatives", () => {
    assert.deepEqual(MOTION_TRAJECTORY_DEFECT_NODES, [0.86, 0.93]);
    for (const [read, node] of [
      [MOTION_TRAJECTORY_DEFECT_FIRST_WEIGHTS, MOTION_TRAJECTORY_DEFECT_NODES[0]],
      [MOTION_TRAJECTORY_DEFECT_SECOND_WEIGHTS, MOTION_TRAJECTORY_DEFECT_NODES[1]],
    ] as const) {
      const [first, second] = weights(node);
      assert.ok(nclose(read[0], first, 1e-15) && nclose(read[1], second, 1e-15), `${node}: ${read}`);
    }
  });

  test("is the nonzero determinant of the two nodes' weights", () => {
    const [a, b] = weights(0.86);
    const [c, d] = weights(0.93);
    assert.ok(nclose(MOTION_TRAJECTORY_DEFECT_DETERMINANT, a * d - b * c, 1e-15));
    assert.ok(Math.abs(MOTION_TRAJECTORY_DEFECT_DETERMINANT) > 1e-4);
  });
});
