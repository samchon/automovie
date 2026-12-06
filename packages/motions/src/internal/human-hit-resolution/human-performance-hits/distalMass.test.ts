import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { motionHumanBody } from "../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { distalMass } from "./distalMass";

test("reads the profile's mass of the forearm and the shank", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const forearm: number | undefined = distalMass(body, "leftLowerArm");
  const shank: number | undefined = distalMass(body, "rightLowerLeg");
  assert.ok(forearm !== undefined && shank !== undefined);
  // de Leva 1996: forearm 1.62 % and shank 4.33 % of a male's body mass.
  assert.ok(Math.abs(forearm / body.massModel.mass - 0.0162) < 0.004, String(forearm));
  assert.ok(Math.abs(shank / body.massModel.mass - 0.0433) < 0.008, String(shank));
  assert.equal(distalMass(body, "rightLowerArm"), forearm);
});

test("reads nothing from a profile without the segment", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("f-average");
  const bare: IAutoMovieMotionHumanBody = { ...body, profile: { ...body.profile, segments: [] } };
  assert.equal(distalMass(bare, "leftLowerLeg"), undefined);
});
