import { prepareExerciseKeyFrom } from "./prepareExerciseKeyFrom";
import { prepareExerciseKeyPinned } from "./prepareExerciseKeyPinned";
import { prepareExerciseKeyPinnedHeading } from "./prepareExerciseKeyPinnedHeading";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("fixes the entry heading for every key and place", async () => {
  const body = await humanFixtureBody("m-average");
  const from = prepareExerciseKeyFrom(body);
  const pinned = prepareExerciseKeyPinned(body, 75, ["leftFoot", "rightFoot"]);
  const heading = prepareExerciseKeyPinnedHeading(body, ["leftFoot", "rightFoot"]);
  for (const key of [from({}, {}), from({ pitch: 30, yaw: 10 }, { knee: 60 })]) {
    const place = { x: 1, y: 0, z: -1 };
    // The bound heading reads the same posture as the heading passed per call.
    assert.deepEqual(pinned(key, place), heading(key, 75, place));
    assert.equal(pinned(key, place).yaw, 75 + key.yaw);
  }
});
