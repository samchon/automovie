import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { IWalkReachStanceEnd } from "./IWalkReachStanceEnd";
import { prepareWalkReachStanceEnd } from "./prepareWalkReachStanceEnd";

test("reads the foot end's offset and keeps its point and pivot readers", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const side of ["left", "right"] as const)
    for (const end of ["heel", "mtp"] as const) {
      const read: IWalkReachStanceEnd = prepareWalkReachStanceEnd(body, side, end);
      assert.deepEqual(read.offset, prepareHumanFootOffset(body, side, end)());
      assert.equal(typeof read.point, "function");
      assert.equal(typeof read.pivot, "function");
    }
});
