import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareFrameHumanBone } from "./prepareFrameHumanBone";

describe("prepareFrameHumanBone", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const reading = body.poseResolution.read(prepareAssembleHumanPosture(body)(posture).pose);

  test("frames the bone where the posture resolves it", () => {
    for (const bone of ["hips", "head", "leftHand", "rightFoot"] as const) {
      const resolved = reading.bone(AutoMovieEngineBoneIndex[bone]);
      const frame = prepareFrameHumanBone(body, bone)(reading);
      assert.ok(vclose(frame.position, resolved.worldPosition, 1e-12), bone);
      assert.ok(qclose(frame.rotation, resolved.worldRotation, 1e-12), bone);
    }
  });
});
