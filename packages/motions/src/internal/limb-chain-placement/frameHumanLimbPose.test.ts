import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameHumanLimbPose } from "./frameHumanLimbPose";

const HALF: number = Math.SQRT1_2;

describe("frameHumanLimbPose", () => {
  const frame = { x: 1, y: 0, z: 0, into: { x: 0, y: HALF, z: 0, w: HALF } };

  test("moves and turns the root into the frame and keeps the joints themselves", () => {
    const joints: IAutoMoviePose["joints"] = [
      { bone: "spine", flexion: 5, abduction: 0, twist: 0 },
    ];
    const out = frameHumanLimbPose(frame, {
      skeleton: "s",
      root: {
        translation: { x: 2, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 2, y: 2, z: 2 },
      },
      joints,
    });
    const t = out.root!.translation;
    assert.ok(Math.abs(t.x) <= 1e-12 && Math.abs(t.y - 1) <= 1e-12 && Math.abs(t.z + 1) <= 1e-12);
    assert.deepEqual(out.root!.rotation, frame.into);
    assert.deepEqual(out.root!.scale, { x: 2, y: 2, z: 2 });
    assert.equal(out.joints, joints);
  });

  test("returns a pose without a root as it is", () => {
    const pose: IAutoMoviePose = { skeleton: "s", root: null, joints: [] };
    assert.equal(frameHumanLimbPose(frame, pose), pose);
  });
});
