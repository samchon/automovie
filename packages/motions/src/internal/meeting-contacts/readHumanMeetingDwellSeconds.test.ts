import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanMeetingDwellSeconds } from "./readHumanMeetingDwellSeconds";

function shared(
  ready: number,
  stroke: number,
  relax: number,
  time: number,
): IAutoMovieMotionHumanMeeting.IShared {
  return {
    meeting: {
      kind: "handover",
      frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
      contacts: {},
      instants: { ready, stroke, relax },
      roles: [
        { name: "giver", subject: "a" },
        { name: "receiver", subject: "b" },
      ],
      solid: true,
    },
    frames: {},
    time,
  };
}

describe("readHumanMeetingDwellSeconds", () => {
  test("reads the contact's span from the stroke to the release", () => {
    assert.equal(readHumanMeetingDwellSeconds(shared(6, 7, 7.25, 0.5)), 0.25);
    assert.equal(readHumanMeetingDwellSeconds(shared(0, 1.5, 3, 0)), 1.5);
  });

  test("ignores the approach and the role's own arrival time", () => {
    assert.equal(
      readHumanMeetingDwellSeconds(shared(0, 7, 7.25, 3)),
      readHumanMeetingDwellSeconds(shared(6.9, 7, 7.25, 0.1)),
    );
  });

  test("reads a rebound with no dwell as zero", () => {
    assert.equal(readHumanMeetingDwellSeconds(shared(2, 3, 3, 0.4)), 0);
  });
});
