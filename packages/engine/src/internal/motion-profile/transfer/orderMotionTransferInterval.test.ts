import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";
import { orderMotionTransferInterval } from "./orderMotionTransferInterval";

function solution(end: number): IMotionTransferSolution {
  return { end, minimum: 0, maximum: 0, direction: 1, at: () => ({ value: 0, rate: 0, acceleration: 0 }) };
}

describe("orderMotionTransferInterval", () => {
  test("puts the earlier end on the left in either argument order", () => {
    const early: IMotionTransferSolution = solution(3);
    const late: IMotionTransferSolution = solution(5);
    assert.equal(orderMotionTransferInterval(early, late).left, early);
    assert.equal(orderMotionTransferInterval(late, early).left, early);
    assert.equal(orderMotionTransferInterval(late, early).right, late);
  });
});
