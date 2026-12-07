import { meetingMeshKey } from "../../../../../test/src/support/motions/meetingMeshKey";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanMeetingMeshAnchors } from "./prepareHumanMeetingMeshAnchors";

describe("prepareHumanMeetingMeshAnchors", async () => {
  const keyA = await meetingMeshKey(["hips", "leftHand"]);
  const keyB = await meetingMeshKey(["hips", "rightHand"]);
  const index = new Map<string, number>([
    ["lead", 0],
    ["follow", 1],
  ]);

  test("binds role indices, resolved bones, and fixed anchor points in authored order", () => {
    const anchors = prepareHumanMeetingMeshAnchors(
      [
        { role: "lead", bone: "leftHand", point: { x: 0.2, y: 1.1, z: 0.3 } },
        { role: "follow", bone: "rightHand", point: { x: -0.2, y: 1.1, z: 0.3 } },
      ],
      index,
      [keyA, keyB],
    );
    assert.deepEqual(anchors, [
      { role: 0, bone: "leftHand", point: { x: 0.2, y: 1.1, z: 0.3 } },
      { role: 1, bone: "rightHand", point: { x: -0.2, y: 1.1, z: 0.3 } },
    ]);
  });

  test("refuses duplicate anchors on the same role and bone", () => {
    assert.throws(
      () =>
        prepareHumanMeetingMeshAnchors(
          [
            { role: "lead", bone: "leftHand", point: { x: 0, y: 1, z: 0 } },
            { role: "lead", bone: "leftHand", point: { x: 0.1, y: 1, z: 0 } },
          ],
          index,
          [keyA, keyB],
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "anchors[1]" &&
        err.value === "leftHand",
    );
  });
});
