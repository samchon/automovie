import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { crossedArm } from "./crossedArm";

describe("crossedArm", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at = (points: Partial<Record<keyof typeof AutoMovieEngineBoneIndex, IAutoMovieVector3>>): IAutoMovieResolvedBones => {
    const bones = Array.from({ length: 64 }, () => ({ worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 } }));
    for (const [name, point] of Object.entries(points)) bones[AutoMovieEngineBoneIndex[name as keyof typeof AutoMovieEngineBoneIndex]] = { worldPosition: point!, worldRotation: { x: 0, y: 0, z: 0, w: 1 } };
    return bones as unknown as IAutoMovieResolvedBones;
  };
  const bones: IAutoMovieResolvedBones = at({
    leftUpperArm: { x: 0.2, y: 1.4, z: 0 },
    leftLowerArm: { x: 0.2, y: 1.1, z: 0 },
    leftHand: { x: 0.2, y: 1.1, z: 0.25 },
    rightUpperArm: { x: -0.2, y: 1.4, z: 0 },
    rightLowerArm: { x: -0.2, y: 1.12, z: 0 },
    rightHand: { x: -0.2, y: 0.86, z: 0 },
  });

  test("measures each link between its displayed joints", () => {
    const left = crossedArm(body, bones, "left");
    assert.deepEqual(left.shoulder, { x: 0.2, y: 1.4, z: 0 });
    assert.ok(Math.abs(left.upper - 0.3) < 1e-12 && Math.abs(left.lower - 0.25) < 1e-12);
    const right = crossedArm(body, bones, "right");
    assert.ok(Math.abs(right.upper - 0.28) < 1e-12 && Math.abs(right.lower - 0.26) < 1e-12);
  });

  test("points each arm's outward side away from the midline and takes the body's upper-arm radius", () => {
    assert.deepEqual(crossedArm(body, bones, "left").outward, { x: 1, y: 0, z: 0 });
    assert.deepEqual(crossedArm(body, bones, "right").outward, { x: -1, y: 0, z: 0 });
    assert.equal(crossedArm(body, bones, "left").radius, body.measure.upperArmRadius);
  });
});
