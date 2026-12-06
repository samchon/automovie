import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTravelLeafWalkSwingsOf } from "./humanTravelLeafWalkSwingsOf";

function window(
  part: IAutoMovieMotionHumanContactWindow["part"],
  start: number,
  end: number,
): IAutoMovieMotionHumanContactWindow {
  return { part, kind: "plant", start, end, support: { kind: "ground" } };
}

function plan(end: number, contacts: IAutoMovieMotionHumanContactWindow[]): IAutoMovieMotionHumanActionPlan {
  return {
    end,
    events: [],
    contacts,
    posture: (): never => {
      throw new Error("not read");
    },
  };
}

test("reads each foot's gaps between its contacts as swings, in film seconds", () => {
  // Shares of a 2 s plan: the left foot leaves at 0.5 s and lands at 1 s;
  // the right foot leaves at 1.2 s and lands at 1.6 s.
  assert.deepEqual(
    humanTravelLeafWalkSwingsOf(
      plan(2, [
        window("leftFoot", 0, 0.25),
        window("leftFoot", 0.5, 1),
        window("rightFoot", 0, 0.6),
        window("rightFoot", 0.8, 1),
      ]),
    ),
    [
      { off: 0.5, on: 1 },
      { off: 1.2, on: 1.6 },
    ],
  );
});

test("swings a foot to the plan's end after its last contact", () => {
  assert.deepEqual(humanTravelLeafWalkSwingsOf(plan(2, [window("leftFoot", 0, 0.5)])), [{ off: 1, on: 2 }]);
});

test("joins overlapping swings of the two feet and ignores other parts", () => {
  assert.deepEqual(
    humanTravelLeafWalkSwingsOf(
      plan(1, [
        window("leftFoot", 0, 0.2),
        window("leftFoot", 0.5, 1),
        window("rightFoot", 0, 0.4),
        window("rightFoot", 0.7, 1),
        window("leftHand", 0, 0.1),
      ]),
    ),
    [{ off: 0.2, on: 0.7 }],
  );
  assert.deepEqual(humanTravelLeafWalkSwingsOf(plan(1, [window("leftHand", 0, 0.5)])), []);
});
