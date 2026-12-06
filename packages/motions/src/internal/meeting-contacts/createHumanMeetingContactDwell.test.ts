import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createHumanMeetingContactDwell } from "./createHumanMeetingContactDwell";

const SOURCE = {
  type: "provisional" as const,
  missing: "a rebound's duration by experience",
};

describe("createHumanMeetingContactDwell", () => {
  test("builds a hold or rebound dwell over an unscattered timing-axis range in seconds", () => {
    for (const kind of ["hold", "rebound"] as const) {
      assert.deepEqual(
        createHumanMeetingContactDwell(kind, "meeting.five", 0.2, 0.1, SOURCE),
        {
          type: kind,
          seconds: {
            key: "meeting.five",
            novice: 0.2,
            elite: 0.1,
            unit: "s",
            source: SOURCE,
            axis: "timing",
          },
        },
      );
    }
  });
});
