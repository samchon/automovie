import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { diveContacts } from "./diveContacts";

describe("diveContacts", () => {
  // Seconds map to the action's share by halving: a two-second plan.
  const ratio = (t: number): number => t / 2;
  const ground = { kind: "ground" } as const;

  test("plants a dive's feet on their balls until the take-off and its leading hand from the landing", () => {
    const windows: IAutoMovieMotionHumanContactWindow[] = diveContacts({
      ratio,
      crouch: 0.4,
      kind: "dive",
      travel: 0.6,
      toLeft: 1,
    });
    assert.deepEqual(windows, [
      { part: "leftFoot", kind: "plant", start: 0, end: 0.2, support: ground, socket: "ball" },
      { part: "rightFoot", kind: "plant", start: 0, end: 0.2, support: ground, socket: "ball" },
      { part: "seat", kind: "lie", start: 0.5, end: 1, support: ground },
      { part: "leftHand", kind: "plant", start: 0.5, end: 1, support: ground },
    ]);
  });

  test("lands the hand on the side the dive travels to", () => {
    const windows: IAutoMovieMotionHumanContactWindow[] = diveContacts({
      ratio,
      crouch: 0.4,
      kind: "dive",
      travel: 0.6,
      toLeft: -1,
    });
    assert.equal(windows.at(-1)?.part, "rightHand");
  });

  test("lays a slide's seat three tenths into its travel while its feet bear and slide", () => {
    const windows: IAutoMovieMotionHumanContactWindow[] = diveContacts({
      ratio,
      crouch: 0.4,
      kind: "slide",
      travel: 0.6,
      toLeft: 1,
    });
    assert.equal(windows.length, 5);
    assert.deepEqual(windows[0], { part: "leftFoot", kind: "plant", start: 0, end: 0.2, support: ground });
    assert.equal(windows[2]!.part, "seat");
    assert.ok(Math.abs(windows[2]!.start - (0.4 + 0.3 * 0.6) / 2) <= 1e-15);
    assert.deepEqual(windows.slice(3), [
      { part: "leftFoot", kind: "bear", start: 0.2, end: 1, support: ground },
      { part: "rightFoot", kind: "bear", start: 0.2, end: 1, support: ground },
    ]);
    assert.ok(!windows.some(({ part }) => part === "leftHand" || part === "rightHand"));
  });
});
