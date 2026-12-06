import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanMeetingLinkTimes } from "./readHumanMeetingLinkTimes";

describe("readHumanMeetingLinkTimes", () => {
  test("gives only the hold's ends when nothing happens inside it", () => {
    assert.deepEqual(readHumanMeetingLinkTimes([], [], undefined, 1, 3), [1, 3]);
  });

  test("adds interior phase keys and numbered gait keys beneath, ascending and distinct", () => {
    const beneath = [
      preparedMotion.part({
        events: [
          { name: "leftHeelStrike0", time: 1.5 },
          { name: "rightToeOff2", time: 2.25 },
          { name: "contact", time: 2.75 },
          { name: "leftHeelStrike", time: 2.5 },
          { name: "rightToeOff3", time: 4 },
        ],
      }),
    ];
    const phases = [
      { name: "reach", time: 2 },
      { name: "early", time: 0.5 },
      { name: "same", time: 1.5 },
    ];
    assert.deepEqual(readHumanMeetingLinkTimes(phases, beneath, undefined, 1, 3), [1, 1.5, 2, 2.25, 3]);
  });

  test("adds each followed event and its time less the follow delay, inside the hold", () => {
    const follow = {
      part: preparedMotion.part({ events: [{ name: "any", time: 2 }, { name: "late", time: 3.5 }] }),
      delay: 0.5,
    };
    assert.deepEqual(readHumanMeetingLinkTimes([], [], follow, 1, 3.25), [1, 1.5, 2, 3, 3.25]);
  });

  test("keeps keys on the hold's boundaries as the boundaries only", () => {
    assert.deepEqual(readHumanMeetingLinkTimes([{ name: "edge", time: 1 }, { name: "edge", time: 3 }], [], undefined, 1, 3), [1, 3]);
  });
});
