import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionMeeting,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";

import { createHumanMeetingContactDwell } from "./createHumanMeetingContactDwell";
import { createHumanMeetingDwellRange } from "./createHumanMeetingDwellRange";
import { motionMeetingLocal } from "./motionMeetingLocal";
import { readHumanMeetingDwellSeconds } from "./readHumanMeetingDwellSeconds";

describe("meeting contact time", () => {
  it("preserves synchronized contact and release when rebasing onto either role's action clock", () => {
    const meeting: IAutoMovieMotionMeeting = {
      kind: "handover",
      frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
      contacts: {},
      instants: { ready: 6, stroke: 7, relax: 7.25 },
      roles: [{ name: "giver", subject: "a" }, { name: "receiver", subject: "b" }],
      solid: true,
    };
    assert.deepEqual(motionMeetingLocal(meeting, 4), { ready: 2, stroke: 3, relax: 3.25 });
    assert.deepEqual(motionMeetingLocal(meeting, 6.5), { ready: -0.5, stroke: 0.5, relax: 0.75 });
    assert.equal(readHumanMeetingDwellSeconds({ meeting, frames: {}, time: 0.5 }), 0.25);
  });

  it("retains the authored dwell endpoints and their provenance for either contact kind", () => {
    const source: IAutoMovieMotionHumanDefault.ISource = {
      type: "provisional",
      missing: "Contact dwell at the two proficiency endpoints",
    };
    const expected = { key: "contact", novice: 0.5, elite: 0.125, unit: "s", source, axis: "timing" };
    assert.deepEqual(createHumanMeetingDwellRange("contact", 0.5, 0.125, source), expected);
    for (const type of ["hold", "rebound"] as const)
      assert.deepEqual(createHumanMeetingContactDwell(type, "contact", 0.5, 0.125, source), {
        type, seconds: expected,
      });
  });
});
