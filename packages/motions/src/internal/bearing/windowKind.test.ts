import type { IAutoMovieMotionHumanEffector } from "@automovie/interface";

import { windowKind } from "./windowKind";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("plants a foot, seats the pelvis and bears every other part", () => {
  assert.equal(windowKind({ type: "foot", side: "left" }), "plant");
  assert.equal(windowKind({ type: "pelvis" }), "seat");
  const bearing: readonly IAutoMovieMotionHumanEffector[] = [
    { type: "hand", side: "left" },
    { type: "knee", side: "right" },
    { type: "back" },
    { type: "held", prop: "cane" },
  ];
  for (const effector of bearing) assert.equal(windowKind(effector), "bear", effector.type);
});
