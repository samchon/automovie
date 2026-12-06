import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareStandPosture } from "./prepareStandPosture";

test("stands the body's relaxed posture at the place and yaw", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stand: ReturnType<typeof prepareStandPosture> = prepareStandPosture(body);
  const stance: ReturnType<typeof prepareStandStance> = prepareStandStance(body);
  for (const [at, yaw] of [
    [{ x: 0, y: 0, z: 0 }, 0],
    [{ x: 1, y: 0.2, z: -2 }, 135],
  ] as const)
    assert.deepEqual(stand(at, yaw), stance(at, yaw, body.relaxed));
});
