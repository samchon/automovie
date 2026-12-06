import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { meetingMeshKey } from "../../../../../tooling/test-runner/src/support/motions/meetingMeshKey";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { requireHumanMeetingMeshBone } from "./requireHumanMeetingMeshBone";

describe("requireHumanMeetingMeshBone", () => {
  test("admits a joint the key pose resolves", async () => {
    const pose = await meetingMeshKey(["hips", "rightHand"]);
    assert.doesNotThrow(() =>
      requireHumanMeetingMeshBone(pose, "rightHand", "contacts[0].a", "lead"),
    );
  });

  test("refuses a joint the key pose lacks, offering the joints it has in index order", async () => {
    const pose = await meetingMeshKey(["rightHand", "hips"]);
    const offered: string[] =
      AutoMovieEngineBoneIndex.hips < AutoMovieEngineBoneIndex.rightHand
        ? ["hips", "rightHand"]
        : ["rightHand", "hips"];
    assert.throws(
      () => requireHumanMeetingMeshBone(pose, "leftHand", "contacts[1].b", "follow"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "contacts[1].b" &&
        error.value === "leftHand" &&
        error.reason.includes('"follow"') &&
        JSON.stringify(error.feasible) ===
          JSON.stringify({ kind: "alternatives", values: offered }),
    );
  });
});
