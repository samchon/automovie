import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { meetingMeshKey } from "../test/motions/meetingMeshKey";

import { requireHumanMeetingMeshKey } from "./requireHumanMeetingMeshKey";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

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
        isHumanMotionAbort(error) &&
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
          isHumanMotionAbort(error) && error.axis === `pose.${inherited}`,
      );
  });
});
