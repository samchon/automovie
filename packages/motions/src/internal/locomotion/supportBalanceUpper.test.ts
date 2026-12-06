import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { supportBalanceUpper } from "./supportBalanceUpper";

function on(part: IAutoMovieMotionHumanContactWindow["part"]): IAutoMovieMotionHumanContactWindow {
  return { part, kind: "bear", start: 0, end: 1, support: { kind: "ground" } };
}

test("carries the back, arms and hands on the lumbar subtree and leaves the rest below", () => {
  for (const part of ["back", "leftUpperArm", "rightLowerArm", "leftHand", "rightHand"] as const)
    assert.ok(supportBalanceUpper(on(part)), part);
  for (const part of ["leftFoot", "seat", "leftUpperLeg", "rightLowerLeg", "head", "chest"] as const)
    assert.ok(!supportBalanceUpper(on(part)), part);
});
