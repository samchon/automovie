import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanSignature } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanSignatureCentre } from "./prepareHumanSignatureCentre";

describe("prepareHumanSignatureCentre", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const bones = body.poseResolution.read(prepareAssembleHumanPosture(body)(posture).pose).map();
  const reader: IAutoMovieMotionHumanSignature.IReader = {
    motion: { end: 1, bones: () => () => bones },
    subject: "ana",
    body,
    yaw: 0,
  };

  test("places the body's centre of mass in the bones read at the time", () => {
    const centre = prepareHumanSignatureCentre(reader)(0);
    assert.deepEqual(centre, AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(body.massModel)(bones));
    assert.ok(centre.y > 0.4 * body.measure.stature && centre.y < 0.7 * body.measure.stature);
  });
});
