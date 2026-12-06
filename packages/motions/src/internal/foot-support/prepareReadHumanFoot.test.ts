import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { HUMAN_FOOT_BEARING } from "./HUMAN_FOOT_BEARING";
import { prepareReadHumanFoot } from "./prepareReadHumanFoot";

describe("prepareReadHumanFoot", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
    prepareResolveHumanPosture(body)({
      root: { x: 0, y: body.measure.hipHeight, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }).pose,
  );
  const foot = prepareReadHumanFoot(body)(bones);

  test("bases a standing body on the sole points within the bearing band of the lowest, left foot first", () => {
    const both: IAutoMovieVector3[] = foot.base();
    const left: IAutoMovieVector3[] = foot.base(["left"]);
    const floor: number = Math.min(...both.map((p: IAutoMovieVector3): number => p.y));
    assert.ok(left.length > 0 && both.length > left.length);
    assert.deepEqual(both.slice(0, left.length), left);
    // The performer faces +Z, so the left foot lies at +X.
    assert.ok(left.every((p: IAutoMovieVector3): boolean => p.x > 0));
    assert.ok(both.every((p: IAutoMovieVector3): boolean => p.y - floor <= HUMAN_FOOT_BEARING + 1e-9));
  });
});
