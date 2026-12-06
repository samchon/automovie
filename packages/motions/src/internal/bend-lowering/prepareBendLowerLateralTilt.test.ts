import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareBendLowerLateralTilt } from "./prepareBendLowerLateralTilt";

describe("prepareBendLowerLateralTilt", async () => {
  const body = await humanFixtureBody("m-average");
  const hips = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const shoulder = body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const lever: number = shoulder.y - hips.y;
  const upright = { root: { x: 1, y: 0, z: 1 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };
  const tilt = prepareBendLowerLateralTilt(body, "left");

  test("tilts by the angle whose tangent is the target's sideways gap from the hips over the shoulder lever", () => {
    assert.ok(nclose(tilt(upright, { x: 1 + hips.x, y: 0, z: 1.3 }), 0, 1e-12));
    const out: number = 0.2;
    assert.ok(nclose(tilt(upright, { x: 1 + hips.x + out, y: 0, z: 1 }), (Math.atan2(-out, lever) * 180) / Math.PI, 1e-12));
  });

  test("reads the target in the upright's heading frame", () => {
    const turned = { ...upright, yaw: 90 };
    // At yaw 90 the body's +X points to world -Z.
    assert.ok(nclose(tilt(turned, { x: 1, y: 0, z: 1 - hips.x }), 0, 1e-12));
  });
});
