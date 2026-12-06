import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { prepareFitHumanPlants } from "./prepareFitHumanPlants";

describe("prepareFitHumanPlants", async () => {
  const body = await humanFixtureBody("m-average");
  const fit = prepareFitHumanPlants(body);

  test("leaves the pose as it is when no limb is planted", () => {
    const pose: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };
    const free = { leftLeg: { point: { x: 0.1, y: 0.1, z: 0 }, bend: { x: 0.1, y: 0.5, z: 0.2 }, planted: false } };
    assert.deepEqual(fit(pose, free), { pose, seeds: {}, values: {} });
    assert.equal(fit(pose, {}).pose, pose);
  });
});
