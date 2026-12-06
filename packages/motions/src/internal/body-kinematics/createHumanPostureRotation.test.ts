import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanPostureRotation } from "./createHumanPostureRotation";

test("copies the centre and the turn into records of its own", () => {
  const about: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const turn: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const rotation = createHumanPostureRotation(about, turn);
  assert.deepEqual(rotation, { about: { x: 1, y: 2, z: 3 }, turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } });
  assert.ok(rotation.about !== about && rotation.turn !== turn);
  // Changing the source afterwards leaves the rotation as it was made.
  about.x = 9;
  turn.w = 0;
  assert.deepEqual([rotation.about.x, rotation.turn.w], [1, Math.SQRT1_2]);
});
