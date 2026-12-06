import type { IAutoMovieMotionMeeting } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { requireHumanMeetingMeshSubject } from "./requireHumanMeetingMeshSubject";

const MEETING: IAutoMovieMotionMeeting = {
  kind: "lift",
  frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
  contacts: {},
  instants: { ready: 1, stroke: 2, relax: 3 },
  roles: [
    { name: "base", subject: "ana" },
    { name: "flyer", subject: "bo" },
  ],
  solid: true,
};

describe("requireHumanMeetingMeshSubject", () => {
  test("returns the performer placed in each role", () => {
    assert.equal(requireHumanMeetingMeshSubject(MEETING, "base", 0), "ana");
    assert.equal(requireHumanMeetingMeshSubject(MEETING, "flyer", 1), "bo");
  });

  test("refuses an empty role on the key pose's role index, offering the meeting's roles", () => {
    assert.throws(
      () => requireHumanMeetingMeshSubject(MEETING, "spotter", 2),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.axis === "roles[2]" &&
        error.value === "spotter" &&
        error.reason.includes('"lift"') &&
        JSON.stringify(error.feasible) ===
          JSON.stringify({ kind: "alternatives", values: ["base", "flyer"] }),
    );
  });
});
