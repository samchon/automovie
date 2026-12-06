import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanChainAxesOf } from "./prepareHumanChainAxesOf";

const OWN: IAutoMovieJointAxes = {
  flexion: { x: 0, y: 0, z: 1 },
  abduction: { x: 1, y: 0, z: 0 },
  twist: { x: 0, y: 1, z: 0 },
};

describe("prepareHumanChainAxesOf", async () => {
  const fixture: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const index: number = AutoMovieEngineBoneIndex.leftLowerArm;
  // The fixture's forearm without axes of its own, and with them.
  const bare: IAutoMovieMotionHumanBody = {
    ...fixture,
    bones: fixture.bones.map((bone, k: number) => {
      if (k !== index || bone === undefined) return bone;
      const { axes: _, ...rest } = bone;
      return rest;
    }),
  };
  const own: IAutoMovieMotionHumanBody = {
    ...fixture,
    bones: fixture.bones.map((bone, k: number) =>
      k === index && bone !== undefined ? { ...bone, axes: OWN } : bone,
    ),
  };

  test("reads a bone's own axes before the humanoid table's", () => {
    assert.ok(prepareHumanChainAxesOf(own)("leftLowerArm") === OWN);
  });

  test("falls back to the humanoid table for a bone without axes", () => {
    assert.ok(
      prepareHumanChainAxesOf(bare)("leftLowerArm") ===
        bare.poseResolution.jointAxes.leftLowerArm,
    );
  });
});
