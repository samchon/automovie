import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanCollidersDistanceToSegment } from "./prepareHumanCollidersDistanceToSegment";

describe("prepareHumanCollidersDistanceToSegment", () => {
  test("measures positive separation outside the body, negative penetration inside the trunk, and subtracts tapered capsule radii", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const bones = motionActionContext.prepareDisplay(body)(context.entry.posture).bones;

    const bare = prepareHumanCollidersDistanceToSegment(body)(bones);
    const tapered = prepareHumanCollidersDistanceToSegment(body, [0.05, 0.02])(bones);

    const farPoint = { x: 0, y: 1.0, z: 2.0 };
    const bareAtFar = bare(farPoint, farPoint);
    const taperedAtFar = tapered(farPoint, farPoint);
    assert.ok(bareAtFar.distance > 1.5);
    assert.ok(Math.abs(bareAtFar.distance - taperedAtFar.distance - 0.05) <= 1e-9);
    assert.equal(taperedAtFar.bone, bareAtFar.bone);

    // Segment piercing straight through the standing chest at y = 1.2 m from z = -0.5 to +0.5 penetrates (< 0).
    const piercing = bare({ x: 0, y: 1.2, z: -0.5 }, { x: 0, y: 1.2, z: 0.5 });
    assert.ok(piercing.distance < 0);
  });
});
