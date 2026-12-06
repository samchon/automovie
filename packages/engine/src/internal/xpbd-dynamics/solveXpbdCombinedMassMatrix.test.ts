import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveXpbdCombinedMassMatrix } from "./solveXpbdCombinedMassMatrix";

describe("solveXpbdCombinedMassMatrix", () => {
  test("solves against the sum of two bodies' matrices", () => {
    const left = [1, 0, 0, 0, 2, 0, 0, 0, 3];
    const right = [1, 0, 0, 0, 2, 0, 0, 0, 1];
    assert.deepEqual(solveXpbdCombinedMassMatrix(left, right, { x: 2, y: 8, z: -4 }), { x: 1, y: 2, z: -1 });
  });

  test("finds no solution for a singular sum", () => {
    const left = [1, 0, 0, 0, 0, 0, 0, 0, 1];
    assert.equal(solveXpbdCombinedMassMatrix(left, [0, 0, 0, 0, 0, 0, 0, 0, 0], { x: 1, y: 1, z: 1 }), null);
  });
});
