import type { IAutoMovieMotionHumanPlanMotionCaptureInstants } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planMotionCaptureInstants } from "./planMotionCaptureInstants";

test("coalesces a millisecond and keeps its first second and distinct labels in declaration order", () => {
  const times: IAutoMovieMotionHumanPlanMotionCaptureInstants.ITimes = [
    { time: 1.0004, label: "grip" },
    { time: 0.25, label: "approach" },
    { time: 1.0001, label: "release" },
    { time: 1.0003, label: "grip" },
    { time: 1.0006, label: "release" },
  ];
  const expected: IAutoMovieMotionHumanPlanMotionCaptureInstants.IResult = [
    { time: 1.0004, label: "grip / release" },
    { time: 0.25, label: "approach" },
    { time: 1.0006, label: "release" },
  ];
  assert.deepEqual(planMotionCaptureInstants(times), expected);
});

test("draws no stills for an empty list", () => {
  assert.deepEqual(planMotionCaptureInstants([]), []);
});
