import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  throwsError,
} from "../../../../../test/src/features/internal/throwsError";
import { humanJointsAdd } from "../../internal/action-channels/humanJointsAdd";

test(
  "adds each clinical angle to its channel and leaves the reused entry intact",
  () => {
    const pose: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { head: [10, 3, -4], spine: [1, 2, 3] },
      limbs: {},
    };
    const part: IAutoMovieMotionHumanPrimitive = humanJointsAdd({
      channels: ["head"],
      start: 0,
      end: 1,
      delta: (seconds: number) =>
        seconds === 0
          ? { head: [-3, 4, 1], neck: [1, -2, 3] }
          : { spine: [1, 0, 0] },
    });
    assert.deepEqual(
      part.write(pose, 0).joints,
      { head: [7, 7, -3], neck: [1, -2, 3], spine: [1, 2, 3] },
      "held, absent and untouched clinical angles",
    );
    assert.ok(
      throwsError(() => part.write(pose, 1)),
      "spine belongs to the trunk",
    );
    assert.deepEqual(pose.joints.head, [10, 3, -4], "entry remains reusable");
  },
);
