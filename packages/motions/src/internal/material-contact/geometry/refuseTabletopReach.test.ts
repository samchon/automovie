import type { IAutoMovieMotionMeetingRole } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { refuseTabletopReach } from "./refuseTabletopReach";

test("refuses an unreachable clasp as reach on the named performer's elbow, with the reason given", () => {
  const role = { name: "second", subject: "ben" } as IAutoMovieMotionMeetingRole;
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => refuseTabletopReach("second", role, "too far"));
  assert.equal(refusal?.kind, "reach");
  assert.equal(refusal?.axis, "elbows.second");
  assert.equal(refusal?.value, "ben");
  assert.equal(refusal?.reason, "too far");
});
