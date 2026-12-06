import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionProfileTransferBlock } from "./IMotionProfileTransferBlock";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";
import { synchronizeMotionTransferTime } from "./synchronizeMotionTransferTime";

function solution(end: number): IMotionTransferSolution {
  return { end, minimum: 0, maximum: 0, direction: 1, at: () => ({ value: 0, rate: 0, acceleration: 0 }) };
}

function block(fastest: number, ...blocked: [number, number][]): IMotionProfileTransferBlock {
  return {
    fastest: solution(fastest),
    blocked: blocked.map(([left, right]) => ({ left: solution(left), right: solution(right) })),
  };
}

describe("synchronizeMotionTransferTime", () => {
  test("waits for the slowest joint's minimum time", () => {
    assert.equal(synchronizeMotionTransferTime([block(2), block(3)], 1), 3);
  });

  test("keeps a requested time that no joint blocks", () => {
    assert.equal(synchronizeMotionTransferTime([block(2), block(3, [4, 6])], 3.5), 3.5);
  });

  test("leaves a blocked open interval at its right end, but not at its left end", () => {
    assert.equal(synchronizeMotionTransferTime([block(2), block(3, [4, 6])], 5), 6);
    assert.equal(synchronizeMotionTransferTime([block(2), block(3, [4, 6])], 4), 4);
  });

  test("chains through overlapping intervals of different joints", () => {
    assert.equal(synchronizeMotionTransferTime([block(2, [5.5, 7]), block(3, [4, 6])], 5), 7);
  });
});
