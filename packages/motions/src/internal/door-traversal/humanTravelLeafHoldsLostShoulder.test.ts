import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanTravelLeafHoldsLostShoulder } from "./humanTravelLeafHoldsLostShoulder";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("humanTravelLeafHoldsLostShoulder", () => {
  test("resolves left and right shoulder world positions symmetrically and tracks root translation", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const posture = motionActionContext(body, {}).entry.posture;
    const leftReader = humanTravelLeafHoldsLostShoulder(body, true);
    const rightReader = humanTravelLeafHoldsLostShoulder(body, false);

    const left = leftReader(posture);
    const right = rightReader(posture);
    assert.ok(left.x > 0 && right.x < 0);
    assert.ok(nclose(left.x, -right.x, 1e-6));
    assert.ok(nclose(left.y, right.y, 1e-6));

    const shift = { x: 0.8, y: 0, z: -1.4 };
    const shifted = leftReader({
      ...posture,
      root: AutoMovieEngineVector3.add(posture.root, shift),
    });
    assert.ok(vclose(shifted, AutoMovieEngineVector3.add(left, shift), 1e-9));
    // Matches resolved bone position at rest.
    const restBones = body.poseResolution
      .prepareBones(["leftUpperArm"])
      .map(motionActionContext(body, {}).entry.pose);
    assert.ok(vclose(left, restBones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition, 1e-6));
  });
});
