import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import { prepareHumanKeyedSupportTracks } from "./prepareHumanKeyedSupportTracks";

test("a static support root cannot mask a joint curve that lost its higher powers", (): void => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, roll: 0,
    joints: { neck: [0, 0, 0] }, limbs: {},
  };
  const root: ReturnType<typeof turnHumanPosture> = turnHumanPosture(posture);
  const end: number = 1e100;
  const result: ReturnType<typeof prepareHumanKeyedSupportTracks> = prepareHumanKeyedSupportTracks([
    { type: "stop", time: 0, root, posture },
    { type: "stop", time: end, root, posture: { ...posture, joints: { neck: [1, 0, 0] } } },
  ], end);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.axis, "keys");
  assert.equal(result.value, null);
});

/** A vault receives the hands while the root is still travelling upwards. */
test("reports a rising touchdown too fast for its remaining rise", (): void => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 2, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
  };
  const inverted: IAutoMovieMotionHumanPosture = {
    ...posture, root: { ...posture.root, y: 2.2 },
  };
  // Rising 0.2 m in 0.2 s admits at most 3 m/s on this monotone span.
  const result: ReturnType<typeof prepareHumanKeyedSupportTracks> =
    prepareHumanKeyedSupportTracks([
      {
        time: 0, type: "pass", posture, root: turnHumanPosture(posture),
        flown: { position: posture.root, velocity: { x: 0, y: 4, z: 0 } },
      },
      { time: 0.2, type: "stop", posture: inverted, root: turnHumanPosture(inverted) },
    ], 0.2);
  assert.equal(result.success, false);
  assert.equal(result.errors[0]!.axis, "keys[0].velocity.y");
});
