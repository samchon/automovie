import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanPlanMotionCaptureInstants } from "@automovie/interface";

import { planMotionCaptureInstants } from "./planMotionCaptureInstants";
import { assertDeepClose } from "../test/motions/assertDeepClose";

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

test("names instants under a femtosecond apart by both and keeps a millisecond apart as two", () => {
  assertDeepClose(
    planMotionCaptureInstants([
      { time: 1.886634915062088, label: "grip closed" },
      { time: 1.8866349150620885, label: "release starts" },
    ]),
    [{ time: 1.886634915062088, label: "grip closed / release starts" }],
  );
  assert.equal(
    planMotionCaptureInstants([
      { time: 1, label: "a" },
      { time: 1.001, label: "b" },
    ]).length,
    2,
  );
});
