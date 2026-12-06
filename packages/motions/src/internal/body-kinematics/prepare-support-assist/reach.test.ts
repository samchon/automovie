import type { IAutoMovieMotionMeetingRole } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { reach } from "./reach";

test("reads the arm's right-angle reach and its straight limit from the segment lengths", () => {
  const role = { body: { measure: { upperArm: 0.3, forearm: 0.4 } } } as unknown as IAutoMovieMotionMeetingRole;
  const side = reach(role);
  assert.ok(Math.abs(side.reach - 0.5) < 1e-15);
  assert.ok(Math.abs(side.limit - 0.7) < 1e-15);
});
