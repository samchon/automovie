import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { readFloorEntryPosture } from "./readFloorEntryPosture";

describe("readFloorEntryPosture", () => {
  test("writes each displayed joint's three clinical angles, missing ones neutral, with no limb goal", () => {
    const context = {
      entry: {
        pose: {
          joints: [
            { bone: "spine", flexion: 20 },
            { bone: "leftLowerLeg", flexion: 90, twist: -5 },
          ],
          root: null,
        },
        posture: { root: { x: 0, y: 0.5, z: 0 }, yaw: 30, pitch: 0, roll: 0, joints: {}, limbs: { left: {} } },
      },
    } as unknown as Pick<IAutoMovieMotionHumanActionContext, "entry">;
    const posture: IAutoMovieMotionHumanPosture = readFloorEntryPosture(context);
    assert.deepEqual(posture.joints, { spine: [20, 0, 0], leftLowerLeg: [90, 0, -5] });
    assert.deepEqual(posture.limbs, {});
    assert.equal(posture.yaw, 30);
  });

  test("resolves back to the displayed pose it reads", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const resolve = prepareResolveHumanPosture(body);
    const shown = resolve({
      root: { x: 0.4, y: 0.6, z: -0.2 },
      yaw: 40,
      pitch: 25,
      roll: -10,
      joints: { spine: [30, 5, 0], leftUpperLeg: [80, 10, 5], rightLowerLeg: [100, 0, 0] },
      limbs: {},
    }).pose;
    const context = {
      entry: { pose: shown, posture: undefined },
    } as unknown as Pick<IAutoMovieMotionHumanActionContext, "entry">;
    const again = resolve(readFloorEntryPosture(context)).pose;
    for (const joint of shown.joints) {
      const other = again.joints.find((candidate) => candidate.bone === joint.bone)!;
      assert.ok(Math.abs((other.flexion ?? 0) - (joint.flexion ?? 0)) < 1e-9, joint.bone);
      assert.ok(Math.abs((other.abduction ?? 0) - (joint.abduction ?? 0)) < 1e-9, joint.bone);
      assert.ok(Math.abs((other.twist ?? 0) - (joint.twist ?? 0)) < 1e-9, joint.bone);
    }
    const a = shown.root!.translation;
    const b = again.root!.translation;
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-9);
  });
});
