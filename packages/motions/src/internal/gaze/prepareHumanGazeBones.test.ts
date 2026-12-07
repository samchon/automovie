import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanGazeBones } from "./prepareHumanGazeBones";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanGazeBones", () => {
  test("resolves the demanded gaze bones and ignores limb goals while respecting joint overrides", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const readEyes = prepareHumanGazeBones(body, "eyes");

    const base = readEyes(standing);
    assert.ok(base[AutoMovieEngineBoneIndex.head] !== undefined);
    assert.ok(base[AutoMovieEngineBoneIndex.leftEye] !== undefined);
    assert.ok(base[AutoMovieEngineBoneIndex.rightEye] !== undefined);

    // Limb goals do not affect gaze bones.
    const withLimb = readEyes({
      ...standing,
      limbs: {
        rightArm: {
          point: { x: 0.4, y: 1.5, z: 0.4 },
          bend: { x: 0.4, y: 1.2, z: 0.1 },
        },
      },
    });
    assert.ok(
      vclose(
        withLimb[AutoMovieEngineBoneIndex.leftEye]!.worldPosition,
        base[AutoMovieEngineBoneIndex.leftEye]!.worldPosition,
        1e-12,
      ),
    );

    // Root translation shifts eye world positions identically.
    const shift = { x: 0.5, y: 0.2, z: -0.3 };
    const shifted = readEyes({
      ...standing,
      root: AutoMovieEngineVector3.add(standing.root, shift),
    });
    assert.ok(
      vclose(
        shifted[AutoMovieEngineBoneIndex.leftEye]!.worldPosition,
        AutoMovieEngineVector3.add(base[AutoMovieEngineBoneIndex.leftEye]!.worldPosition, shift),
        1e-12,
      ),
    );

    // Overriding head yaw rotates the eyes away from their unrotated positions.
    const turned = readEyes(standing, { ...standing.joints, head: [0, 0, 35] });
    assert.ok(
      AutoMovieEngineVector3.distance(
        turned[AutoMovieEngineBoneIndex.leftEye]!.worldPosition,
        base[AutoMovieEngineBoneIndex.leftEye]!.worldPosition,
      ) > 1e-3,
    );
  });
});
