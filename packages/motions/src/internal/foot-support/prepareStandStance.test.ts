import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareStandStance } from "./prepareStandStance";

describe("prepareStandStance", async () => {
  const body = await humanFixtureBody("m-average");
  const stance = prepareStandStance(body);

  test("stands the feet at their rest spread on ankle height, turned with the yaw about the given point", () => {
    const at = { x: 2, y: 0, z: -1 };
    const posture = stance(at, 90, {});
    const rest = body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
    const left = posture.limbs.leftLeg!.point;
    // At yaw 90, the body's +X (its left) points to world -Z.
    assert.ok(nclose(left.y, body.measure.ankleHeight, 1e-12));
    assert.ok(nclose(left.z, at.z - rest.x, 1e-12));
    assert.ok(nclose(left.x, at.x + rest.z, 1e-12));
    assert.equal(posture.yaw, 90);
    assert.equal(posture.pitch, 0);
  });

  test("lays the upright column over the given arm angles", () => {
    const posture = stance({ x: 0, y: 0, z: 0 }, 0, { leftUpperArm: [10, 0, 0], spine: [99, 0, 0] });
    assert.deepEqual(posture.joints.leftUpperArm, [10, 0, 0]);
    assert.deepEqual(posture.joints.spine, body.upright.joints.spine);
  });
});
