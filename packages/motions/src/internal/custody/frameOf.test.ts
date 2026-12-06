import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { frameOf } from "./frameOf";

const GIVER = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const TAKER = { position: { x: 1, y: 1, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
const MEETING = {
  meeting: { roles: [{ name: "giver", subject: "ana" }, { name: "taker", subject: "ben" }] },
  frames: { giver: GIVER, taker: TAKER },
};

describe("frameOf", () => {
  test("reads the frame of the role the performer plays", () => {
    assert.equal(frameOf({ subject: "ana" }, MEETING), GIVER);
    assert.equal(frameOf({ subject: "ben" }, MEETING), TAKER);
  });

  test("refuses a performer with no role, or a role without a frame, listing the cast", () => {
    for (const [subject, meeting] of [
      ["cy", MEETING],
      ["ben", { ...MEETING, frames: { giver: GIVER } }],
    ] as const)
      assert.throws(
        () => frameOf({ subject }, meeting),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.value === subject &&
          JSON.stringify(error.feasible) === JSON.stringify({ kind: "alternatives", values: ["ana", "ben"] }),
      );
  });
});
