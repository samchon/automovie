import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { placeStuntFallOnto } from "./placeStuntFallOnto";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0, z: 0 },
  yaw: 0,
  pitch: -90,
  roll: 0,
  joints: {},
  limbs: {},
};

test("rests the body's lowest point on the surface below the hips", () => {
  const placed: IAutoMovieMotionHumanPosture = placeStuntFallOnto(
    POSTURE,
    { x: 2, y: 0.5, z: 3 },
    { x: 0.2, y: 0.9, z: -0.1 },
    -0.15,
  );
  assert.ok(Math.abs(placed.root.x - 1.8) < 1e-12);
  assert.equal(placed.root.y, 0.65);
  assert.equal(placed.root.z, 3.1);
  assert.equal(placed.pitch, -90);
});

test("ignores the offset's height, which the lowest point replaces", () => {
  const a = placeStuntFallOnto(POSTURE, { x: 0, y: 0, z: 0 }, { x: 0, y: 0.2, z: 0 }, 0.1);
  const b = placeStuntFallOnto(POSTURE, { x: 0, y: 0, z: 0 }, { x: 0, y: 5, z: 0 }, 0.1);
  assert.deepEqual(a.root, b.root);
});
