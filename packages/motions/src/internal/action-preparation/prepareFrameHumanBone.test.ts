import { qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareFrameHumanBone } from "./prepareFrameHumanBone";

describe("prepareFrameHumanBone", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const reading = body.poseResolution.read(prepareAssembleHumanPosture(body)(posture).pose);

  test("frames the bone where the posture resolves it", () => {
    for (const bone of ["hips", "head", "leftHand", "rightFoot"] as const) {
      const resolved = reading.bone(reading.index(bone));
      const frame = prepareFrameHumanBone(body, bone)(reading);
      assert.ok(vclose(frame.position, resolved.worldPosition, 1e-12), bone);
      assert.ok(qclose(frame.rotation, resolved.worldRotation, 1e-12), bone);
    }
  });
});
