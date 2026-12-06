import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { placeStuntFallAt } from "./placeStuntFallAt";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 9, y: 9, z: 9 },
  yaw: 30,
  pitch: -10,
  roll: 5,
  joints: { spine: [10, 0, 0] },
  limbs: {},
};

test("puts the root where the hips land at the given root-to-hips offset", () => {
  const placed: IAutoMovieMotionHumanPosture = placeStuntFallAt(
    POSTURE,
    { x: 1, y: 0.9, z: -2 },
    { x: 0.1, y: 0.95, z: 0 },
  );
  assert.ok(Math.abs(placed.root.x - 0.9) < 1e-12);
  assert.ok(Math.abs(placed.root.y + 0.05) < 1e-12);
  assert.equal(placed.root.z, -2);
  assert.deepEqual({ ...placed, root: POSTURE.root }, POSTURE);
  assert.deepEqual(POSTURE.root, { x: 9, y: 9, z: 9 });
});
