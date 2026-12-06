import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crawlContacts } from "./crawlContacts";

describe("crawlContacts", () => {
  const ground = { kind: "ground" } as const;
  const support = { left: ground, right: ground };
  const none = { leftHand: [], rightHand: [], leftKnee: [], rightKnee: [] };

  test("plants the palms from their landing, keeps the feet down throughout and bears on the knees from theirs", () => {
    const windows: IAutoMovieMotionHumanContactWindow[] = crawlContacts({
      handsDown: 1,
      kneesDown: 0.5,
      duration: 2,
      bear: false,
      support,
      swings: none,
    });
    assert.deepEqual(windows, [
      { part: "leftHand", kind: "plant", start: 0.5, end: 1, support: ground },
      { part: "rightHand", kind: "plant", start: 0.5, end: 1, support: ground },
      { part: "leftFoot", kind: "plant", start: 0, end: 1, support: ground },
      { part: "rightFoot", kind: "plant", start: 0, end: 1, support: ground },
      { part: "leftLowerLeg", kind: "bear", region: "kneeLeft", start: 0.25, end: 1, support: ground },
      { part: "rightLowerLeg", kind: "bear", region: "kneeRight", start: 0.25, end: 1, support: ground },
    ]);
  });

  test("lifts each limb over its swings and its foot with its knee", () => {
    const windows: IAutoMovieMotionHumanContactWindow[] = crawlContacts({
      handsDown: 1,
      kneesDown: 0.5,
      duration: 4,
      bear: false,
      support,
      swings: { ...none, leftHand: [{ start: 2, end: 2.4 }], rightKnee: [{ start: 2.6, end: 3 }] },
    });
    const of = (part: IAutoMovieMotionHumanContactWindow["part"]) =>
      windows.filter((w) => w.part === part).map(({ start, end }) => [start * 4, end * 4]);
    assert.deepEqual(of("leftHand"), [[1, 2], [2.4, 4]]);
    assert.deepEqual(of("rightHand"), [[1, 4]]);
    assert.deepEqual(of("rightFoot"), [[0, 2.6], [3, 4]]);
    assert.deepEqual(of("rightLowerLeg"), [[0.5, 2.6], [3, 4]]);
  });

  test("bears nothing on the knees of a bear crawl", () => {
    const windows: IAutoMovieMotionHumanContactWindow[] = crawlContacts({
      handsDown: 1,
      kneesDown: 0.5,
      duration: 2,
      bear: true,
      support,
      swings: none,
    });
    assert.ok(!windows.some(({ part }) => part === "leftLowerLeg" || part === "rightLowerLeg"));
  });

  test("leaves out a knee window that would close before it opens", () => {
    const windows: IAutoMovieMotionHumanContactWindow[] = crawlContacts({
      handsDown: 1,
      kneesDown: 3,
      duration: 4,
      bear: false,
      support,
      swings: { ...none, leftKnee: [{ start: 2, end: 2.5 }] },
    });
    assert.deepEqual(
      windows.filter(({ part }) => part === "leftLowerLeg").map(({ start, end }) => [start * 4, end * 4]),
      [[2.5, 4]],
    );
  });
});
