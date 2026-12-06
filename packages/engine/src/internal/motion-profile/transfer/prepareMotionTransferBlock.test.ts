import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { prepareMotionTransferBlock } from "./prepareMotionTransferBlock";

function joint(from: Profile.ITransferState, to: Profile.ITransferState): Profile.ITransferJoint {
  return { from, to, rate: 2, acceleration: 1, jerk: 1 };
}

describe("prepareMotionTransferBlock", () => {
  test("is done at once for an identical resting state", () => {
    const block = prepareMotionTransferBlock(joint({ value: 2, rate: 0, acceleration: 0 }, { value: 2, rate: 0, acceleration: 0 }));
    assert.equal(block?.fastest.end, 0);
    assert.deepEqual(block?.blocked, []);
  });

  test("blocks nothing after the minimum time of a rest-to-rest move", () => {
    const block = prepareMotionTransferBlock(joint({ value: 0, rate: 0, acceleration: 0 }, { value: 10, rate: 0, acceleration: 0 }));
    assert.ok(Math.abs(block!.fastest.end - 8) < 1e-12);
    assert.deepEqual(block?.blocked, []);
  });

  test("takes the identity as fastest for an identical moving state and orders every blocked interval after it", () => {
    const state: Profile.ITransferState = { value: 0, rate: 1, acceleration: 0 };
    const block = prepareMotionTransferBlock(joint(state, { ...state }));
    assert.ok(block);
    assert.equal(block.fastest.end, 0);
    for (const { left, right } of block.blocked) {
      assert.ok(block.fastest.end <= left.end);
      assert.ok(left.end < right.end);
    }
  });
});
