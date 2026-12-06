import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { prepareMotionTransferAtDuration } from "./prepareMotionTransferAtDuration";
import { prepareMotionTransferBlock } from "./prepareMotionTransferBlock";

const rest: Profile.ITransferJoint = {
  from: { value: 0, rate: 0, acceleration: 0 },
  to: { value: 10, rate: 0, acceleration: 0 },
  rate: 2,
  acceleration: 1,
  jerk: 1,
};

describe("prepareMotionTransferAtDuration", () => {
  test("reuses the fastest boundary profile at its own end", () => {
    const block = prepareMotionTransferBlock(rest)!;
    assert.equal(prepareMotionTransferAtDuration(rest, block, block.fastest.end), block.fastest);
  });

  test("solves a longer duration so the move arrives then", () => {
    const solution = prepareMotionTransferAtDuration(rest, prepareMotionTransferBlock(rest)!, 11);
    assert.equal(solution?.end, 11);
    assert.deepEqual(solution?.at(11), rest.to);
  });

  test("coasts at constant rate when the travel equals rate times duration", () => {
    const moving: Profile.ITransferJoint = {
      from: { value: 0, rate: 2, acceleration: 0 },
      to: { value: 6, rate: 2, acceleration: 0 },
      rate: 4,
      acceleration: 1,
      jerk: 1,
    };
    const solution = prepareMotionTransferAtDuration(moving, prepareMotionTransferBlock(moving)!, 3);
    assert.deepEqual(solution?.at(1), { value: 2, rate: 2, acceleration: 0 });
  });
});
