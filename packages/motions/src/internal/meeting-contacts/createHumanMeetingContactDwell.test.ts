import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createHumanMeetingContactDwell } from "./createHumanMeetingContactDwell";
import { createHumanMeetingDwellRange } from "./createHumanMeetingDwellRange";

const SOURCE = { type: "provisional" as const, missing: "a rebound's duration by experience" };

describe("createHumanMeetingContactDwell", () => {
  test("types the dwell as a hold or a rebound over the same timing range", () => {
    for (const kind of ["hold", "rebound"] as const)
      assert.deepEqual(createHumanMeetingContactDwell(kind, "meeting.five", 0.2, 0.1, SOURCE), {
        type: kind,
        seconds: createHumanMeetingDwellRange("meeting.five", 0.2, 0.1, SOURCE),
      });
  });
});
