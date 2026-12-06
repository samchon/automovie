import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../body-kinematics/prepareResolveHumanPosture";
import { CRAWL_CHAIN_MEASURED } from "../CRAWL_CHAIN_MEASURED";
import { CRAWL_CHAIN_RESOLUTION } from "../CRAWL_CHAIN_RESOLUTION";
import { prepareCrawlTrunkPosture } from "../prepareCrawlTrunkPosture";
import { prepareThighMeetsTrunk } from "./prepareThighMeetsTrunk";

describe("prepareThighMeetsTrunk", () => {
  async function meets() {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const upright: IAutoMovieResolvedBones = preparePoseBones(body, CRAWL_CHAIN_MEASURED)(
      prepareResolveHumanPosture(body)(prepareCrawlTrunkPosture(body, 0)(0, 0, 0, 0)).pose,
    );
    return prepareThighMeetsTrunk(body, upright, { x: 0, y: 0, z: 1 });
  }

  test("grants a flexion that leaves the thigh clear of the trunk unchanged", async () => {
    const meet = await meets();
    for (const side of ["left", "right"] as const) assert.equal(meet(side)(30), 30, side);
  });

  test("stops a deep flexion where the thigh meets the trunk, a limit that is itself granted", async () => {
    const meet = await meets();
    for (const side of ["left", "right"] as const) {
      const limit: number = meet(side)(170);
      assert.ok(limit > 30 && limit < 170, `${side}: ${limit}`);
      assert.equal(meet(side)(limit), limit, side);
    }
  });

  test("meets the trunk at the same flexion on both sides of a symmetric body", async () => {
    const meet = await meets();
    assert.ok(Math.abs(meet("left")(170) - meet("right")(170)) <= 2 * CRAWL_CHAIN_RESOLUTION);
  });
});
