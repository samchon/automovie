import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createHumanMeetingDwellRange } from "./createHumanMeetingDwellRange";

const SOURCE = { type: "provisional" as const, missing: "a clasp's duration by experience" };

describe("createHumanMeetingDwellRange", () => {
  test("ranges the dwell in seconds on the timing axis from novice to elite, unscattered", () => {
    assert.deepEqual(createHumanMeetingDwellRange("meeting.hold", 2.5, 1.5, SOURCE), {
      key: "meeting.hold",
      novice: 2.5,
      elite: 1.5,
      unit: "s",
      source: SOURCE,
      axis: "timing",
    });
  });
});
