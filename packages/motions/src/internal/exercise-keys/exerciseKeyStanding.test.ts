import { exerciseKeyStanding } from "./exerciseKeyStanding";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { assert, test } from "../../../../../test/src/support/unit";

test("keys the body's one relaxed record, untilted and unlifted", async () => {
  const body = await humanFixtureBody("m-average");
  const key = exerciseKeyStanding(body);
  assert.deepEqual([key.pitch, key.roll, key.yaw, key.lift], [0, 0, 0, 0]);
  // Spans compare the relaxed record by identity, so it is never copied.
  assert.equal(key.joints, body.relaxed);
  assert.equal(exerciseKeyStanding(body).joints, key.joints);
});
