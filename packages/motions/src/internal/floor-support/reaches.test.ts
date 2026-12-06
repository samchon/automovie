import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IJointReach } from "./IJointReach";
import { reaches } from "./reaches";

describe("reaches", () => {
  test("lists only joints that carry some but not all of the read colliders", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const bones: string[] = reaches(body).map((joint: IJointReach) => joint.bone);
    // The hips carry the trunk, thighs and arms alike; the fingers carry none.
    assert.ok(!bones.includes("hips"));
    assert.ok(!bones.includes("leftIndexProximal"));
    for (const bone of ["leftUpperArm", "leftLowerArm", "rightUpperArm", "rightLowerArm"])
      assert.ok(bones.includes(bone), bone);
    assert.equal(new Set(bones).size, bones.length);
  });

  test("reaches farther from a joint than from the joint below it on the chain", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const reach = new Map(reaches(body).map((joint: IJointReach) => [joint.bone, joint.reach]));
    for (const side of ["left", "right"]) {
      const upper: number = reach.get(`${side}UpperArm`)!;
      const lower: number = reach.get(`${side}LowerArm`)!;
      assert.ok(lower > 0);
      // The shoulder reaches the forearm's colliders past the upper arm's length.
      assert.ok(upper > lower + 0.2, `${side}: ${upper} vs ${lower}`);
      // No collider of one arm lies farther than an arm span from its shoulder.
      assert.ok(upper < body.measure.stature, `${side}: ${upper}`);
    }
  });

  test("reads mirrored arms alike on a symmetric body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const reach = new Map(reaches(body).map((joint: IJointReach) => [joint.bone, joint.reach]));
    for (const part of ["UpperArm", "LowerArm"])
      assert.ok(Math.abs(reach.get(`left${part}`)! - reach.get(`right${part}`)!) < 1e-9);
  });
});
