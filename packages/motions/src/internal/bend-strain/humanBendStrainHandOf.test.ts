import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBendChain } from "../bend-search/IHumanBendChain";
import { prepareHumanBendChain } from "../bend-search/prepareHumanBendChain";
import { prepareHumanBendTrunk } from "../bend-search/prepareHumanBendTrunk";
import { humanBendStrainHandOf } from "./humanBendStrainHandOf";

describe("humanBendStrainHandOf", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const trunk = prepareHumanBendTrunk(body)(motionActionContext(body, {}).entry.posture);

  test("reads each side's own hand axes and a wrist range that bends both ways", (): void => {
    for (const side of ["left", "right"] as const satisfies readonly AutoMovieHumanSide[]) {
      const chain: IHumanBendChain = prepareHumanBendChain(body, side)(trunk)!;
      const hand = humanBendStrainHandOf(chain, body, side);
      assert.equal(hand.axes, side === "left" ? chain.axes.leftHand : chain.axes.rightHand, side);
      assert.notEqual(hand.axes, undefined, side);
      const flexion = hand.range?.flexion;
      assert.ok(flexion !== null && flexion !== undefined && flexion.min < 0 && 0 < flexion.max, side);
    }
  });

  test("reads the same range on either hand, as the rig is symmetric", (): void => {
    const left = humanBendStrainHandOf(prepareHumanBendChain(body, "left")(trunk)!, body, "left");
    const right = humanBendStrainHandOf(prepareHumanBendChain(body, "right")(trunk)!, body, "right");
    assert.deepEqual(left.range, right.range);
  });
});
