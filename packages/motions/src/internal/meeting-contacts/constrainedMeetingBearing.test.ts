import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constrainedMeetingBearing } from "./constrainedMeetingBearing";

describe("constrainedMeetingBearing", () => {
  test("gives a part with no contacts, inputs, limits or forces as unconstrained", () => {
    assert.equal(constrainedMeetingBearing(preparedMotion.part()), false);
  });

  test("gives a part constrained by a limit or a force alone", () => {
    const limit = { joints: {}, start: 0, end: 1 };
    const force = { kind: "sustained" as const, subject: "b", at: "wristRight" as const, start: 0, end: 1, force: { x: 0, y: 0, z: 50 } };
    assert.equal(constrainedMeetingBearing(preparedMotion.part({ limits: [limit] })), true);
    assert.equal(constrainedMeetingBearing(preparedMotion.part({ forces: [force] })), true);
  });
});
