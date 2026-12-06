import { meetingMeshKey } from "../../../../../tooling/test-runner/src/support/motions/meetingMeshKey";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { requireHumanMeetingMeshKey } from "./requireHumanMeetingMeshKey";

describe("requireHumanMeetingMeshKey", () => {
  test("returns the very key pose authored for the role", async () => {
    const lead = await meetingMeshKey(["rightHand"]);
    const follow = await meetingMeshKey(["leftHand"]);
    assert.equal(requireHumanMeetingMeshKey({ pose: { lead, follow } }, "follow"), follow);
  });

  test("refuses a role with no body, listing the roles the pose has", async () => {
    const lead = await meetingMeshKey(["rightHand"]);
    assert.throws(
      () => requireHumanMeetingMeshKey({ pose: { lead } }, "follow"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "pose.follow" &&
        JSON.stringify(error.feasible) ===
          JSON.stringify({ kind: "alternatives", values: ["lead"] }),
    );
  });

  test("reads only the pose's own roles, never an inherited property", async () => {
    const lead = await meetingMeshKey(["rightHand"]);
    for (const inherited of ["toString", "constructor", "__proto__"])
      assert.throws(
        () => requireHumanMeetingMeshKey({ pose: { lead } }, inherited),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal && error.axis === `pose.${inherited}`,
      );
  });
});
