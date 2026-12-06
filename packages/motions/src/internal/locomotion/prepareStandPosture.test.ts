import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareStandPosture } from "./prepareStandPosture";

describe("prepareStandPosture", () => {
  test("places an upright relaxed stance over the floor point and translates cleanly with origin and yaw", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const stand = prepareStandPosture(body);

    const origin = stand({ x: 0, y: 0, z: 0 }, 0);
    assert.equal(origin.yaw, 0);
    assert.equal(origin.pitch, 0);
    assert.equal(origin.roll, 0);
    // Standing root lies at the rig origin (near y = 0); hips sit at hipHeight above it.
    assert.ok(Math.abs(origin.root.y) < 0.05);
    assert.deepEqual(origin.joints.leftUpperArm, body.relaxed.leftUpperArm);
    assert.deepEqual(origin.joints.rightUpperArm, body.relaxed.rightUpperArm);
    assert.ok(origin.limbs.leftLeg !== undefined && origin.limbs.rightLeg !== undefined);
    assert.ok(Math.abs(origin.limbs.leftLeg.point.y - body.measure.ankleHeight) <= 1e-12);
    assert.ok(Math.abs(origin.limbs.rightLeg.point.y - body.measure.ankleHeight) <= 1e-12);
    assert.ok(
      Math.abs(origin.limbs.leftLeg.point.x + origin.limbs.rightLeg.point.x) <= 1e-12,
    );

    const displaced = stand({ x: 1.5, y: 0.25, z: -2 }, 0);
    assert.ok(
      vclose(
        displaced.root,
        { x: origin.root.x + 1.5, y: origin.root.y + 0.25, z: origin.root.z - 2 },
        1e-12,
      ),
    );

    // Turning 180 degrees flips the lateral ankle coordinates while preserving height.
    const turned = stand({ x: 0, y: 0, z: 0 }, 180);
    assert.equal(turned.yaw, 180);
    assert.ok(Math.abs(turned.limbs.leftLeg!.point.x + origin.limbs.leftLeg.point.x) <= 1e-12);
    assert.ok(Math.abs(turned.limbs.leftLeg!.point.y - origin.limbs.leftLeg.point.y) <= 1e-12);
  });
});
