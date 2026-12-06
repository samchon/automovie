import { meetingMeshKey } from "../../../../../tooling/test-runner/src/support/motions/meetingMeshKey";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { requireHumanMeetingMeshJoint } from "./requireHumanMeetingMeshJoint";

describe("requireHumanMeetingMeshJoint", () => {
  const index: ReadonlyMap<string, number> = new Map([
    ["lead", 0],
    ["follow", 1],
  ]);

  test("returns the role's place in the cast with the admitted joint", async () => {
    const keys = [await meetingMeshKey(["rightHand"]), await meetingMeshKey(["leftHand"])];
    assert.deepEqual(
      requireHumanMeetingMeshJoint({ role: "follow", bone: "leftHand" }, "contacts[0].b", index, keys),
      { role: 1, bone: "leftHand" },
    );
  });

  test("refuses a role outside the cast before reading any key pose", () => {
    assert.throws(
      () =>
        requireHumanMeetingMeshJoint({ role: "third", bone: "head" }, "contacts[2].a", index, []),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "contacts[2].a.role" &&
        error.value === "third" &&
        JSON.stringify(error.feasible) ===
          JSON.stringify({ kind: "alternatives", values: ["lead", "follow"] }),
    );
  });

  test("refuses a joint the named role's key pose lacks on the endpoint's bone axis", async () => {
    const keys = [await meetingMeshKey(["rightHand"]), await meetingMeshKey(["leftHand"])];
    assert.throws(
      () => requireHumanMeetingMeshJoint({ role: "lead", bone: "leftHand" }, "contacts[0].a", index, keys),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "contacts[0].a.bone" &&
        error.value === "leftHand" &&
        error.reason.includes('"lead"'),
    );
  });
});
