import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanGoalJoint } from "./prepareHumanGoalJoint";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

describe("prepareHumanGoalJoint", () => {
  test("extracts the requested bone's clinical angles across keyed poses and zeros absent bones", () => {
    const track = prepareHumanGoalJoint(
      "rightUpperArm",
      [
        {
          type: "stop",
          time: 0,
          posture: POSTURE,
          pose: {
            skeleton: "human",
            root: null,
            joints: [{ bone: "rightUpperArm", flexion: 15, abduction: 30, twist: -10 }],
          },
        },
        {
          type: "stop",
          time: 1,
          posture: POSTURE,
          pose: {
            skeleton: "human",
            root: null,
            joints: [{ bone: "leftUpperArm", flexion: 90, abduction: 0, twist: 0 }],
          },
        },
      ],
      0,
      1,
    );
    assert.equal(track.type, "joint");
    if (track.type === "joint") {
      assert.equal(track.bone, "rightUpperArm");
      assert.equal(track.blend, "replace");
      const read = prepareReadPreparedVector(track.angles);
      const start = read(0);
      assert.ok(nclose(start.x, 15, 1e-9));
      assert.ok(nclose(start.y, 30, 1e-9));
      assert.ok(nclose(start.z, -10, 1e-9));
      const end = read(1);
      assert.ok(nclose(end.x, 0, 1e-9));
      assert.ok(nclose(end.y, 0, 1e-9));
      assert.ok(nclose(end.z, 0, 1e-9));
    }
  });
});
