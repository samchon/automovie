import type { IAutoMovieMotionMeeting } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { motionMeetingLocal } from "./motionMeetingLocal";

const MEETING: IAutoMovieMotionMeeting = {
  kind: "handover",
  frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
  contacts: {},
  instants: { ready: 6, stroke: 7, relax: 7.25 },
  roles: [
    { name: "giver", subject: "a" },
    { name: "receiver", subject: "b" },
  ],
  solid: true,
};

describe("motionMeetingLocal", () => {
  test("rebases every shared instant onto the action's own clock", () => {
    // Film seconds minus the action's start, computed by hand.
    assert.deepEqual(motionMeetingLocal(MEETING, 4), {
      ready: 2,
      stroke: 3,
      relax: 3.25,
    });
    // An action that starts after `ready` reads it before its own zero.
    assert.deepEqual(motionMeetingLocal(MEETING, 6.5), {
      ready: -0.5,
      stroke: 0.5,
      relax: 0.75,
    });
  });

  test("returns to the film instants when the start is added back", () => {
    for (const start of [0, 1.125, 6, 7.25, 10]) {
      const local = motionMeetingLocal(MEETING, start);
      assert.equal(local.ready + start, MEETING.instants.ready);
      assert.equal(local.stroke + start, MEETING.instants.stroke);
      assert.equal(local.relax + start, MEETING.instants.relax);
    }
  });

  test("keeps the spans between the instants whatever the start", () => {
    for (const start of [0, 3, 9]) {
      const local = motionMeetingLocal(MEETING, start);
      assert.equal(local.stroke - local.ready, 1);
      assert.equal(local.relax - local.stroke, 0.25);
    }
  });
});
