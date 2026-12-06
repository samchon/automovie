import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { crossedArm } from "./crossedArm";
import { preparePlace } from "./preparePlace";

describe("preparePlace", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones = Array.from({ length: 64 }, () => ({ worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 } }));
  bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition = { x: 0.2, y: 1.4, z: 0 };
  bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition = { x: -0.2, y: 1.4, z: 0 };
  const resolved = bones as unknown as IAutoMovieResolvedBones;
  const left = crossedArm(body, resolved, "left");
  const right = crossedArm(body, resolved, "right");
  const shoulder = { x: -0.2, y: 1.4, z: 0 };
  const elbow = { x: -0.2, y: 1.1, z: 0 };

  test("lays the palm three quarters down the other upper arm, on its front at its radius", () => {
    const place = preparePlace(left, right, shoulder, 0)(elbow);
    assert.ok(vclose(place.point, { x: -0.2, y: 1.4 - 0.225, z: right.radius }, 1e-12));
  });

  test("moves the palm along the arm by the shift, no farther than the shoulder or the elbow", () => {
    assert.ok(vclose(preparePlace(left, right, shoulder, 0.05)(elbow).point, { x: -0.2, y: 1.4 - 0.275, z: right.radius }, 1e-12));
    assert.ok(vclose(preparePlace(left, right, shoulder, 1)(elbow).point, { x: -0.2, y: 1.1, z: right.radius }, 1e-12));
    assert.ok(vclose(preparePlace(left, right, shoulder, -1)(elbow).point, { x: -0.2, y: 1.4, z: right.radius }, 1e-12));
  });

  test("frames the place with its normal out of the arm's front and its fingers round the arm's outside", () => {
    const { frame } = preparePlace(left, right, shoulder, 0)(elbow);
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(frame, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(frame, { x: 0, y: 0, z: 1 }), { x: -1, y: 0, z: 0 }, 1e-12));
  });
});
