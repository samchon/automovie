import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { uprightPose } from "./uprightPose";

const UP = { x: 0, y: 1, z: 0 };

describe("uprightPose", () => {
  test("turns the pose so its up points up in the world and keeps its position", () => {
    const frame = { x: 0, y: 0, z: Math.sin(Math.PI / 8), w: Math.cos(Math.PI / 8) };
    const tilted = { x: Math.sin(0.3), y: 0, z: 0, w: Math.cos(0.3) };
    const pose = { position: { x: 1, y: 2, z: 3 }, rotation: tilted };
    const upright = uprightPose(pose, frame);
    const up = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(frame, upright.rotation),
      UP,
    );
    assert.ok(Math.abs(up.x) < 1e-12 && Math.abs(up.y - 1) < 1e-12 && Math.abs(up.z) < 1e-12, JSON.stringify(up));
    assert.equal(upright.position, pose.position);
  });

  test("keeps the heading of a pose already upright", () => {
    const yaw = { x: 0, y: Math.sin(0.4), z: 0, w: Math.cos(0.4) };
    const upright = uprightPose({ position: { x: 0, y: 0, z: 0 }, rotation: yaw }, { x: 0, y: 0, z: 0, w: 1 });
    for (const key of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(upright.rotation[key] - yaw[key]) < 1e-12, key);
  });
});
