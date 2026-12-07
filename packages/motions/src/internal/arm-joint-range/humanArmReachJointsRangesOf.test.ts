import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanArmReachJointsRangesOf } from "./humanArmReachJointsRangesOf";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("humanArmReachJointsRangesOf", () => {
  test("reads ordered flexion ranges for upper arm, lower arm, and hand", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const ranges = humanArmReachJointsRangesOf(body);
    assert.ok(
      ranges.upper !== null &&
        ranges.upper.flexion !== null &&
        ranges.upper.flexion.min < ranges.upper.flexion.max,
    );
    assert.ok(
      ranges.lower !== null &&
        ranges.lower.flexion !== null &&
        ranges.lower.flexion.min < ranges.lower.flexion.max,
    );
    assert.ok(
      ranges.hand !== null &&
        ranges.hand.flexion !== null &&
        ranges.hand.flexion.min < ranges.hand.flexion.max,
    );
  });
});
