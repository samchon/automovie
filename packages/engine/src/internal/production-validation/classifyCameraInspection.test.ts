import type { IAutoMovieCameraInspection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { classifyCameraInspection } from "./classifyCameraInspection";

const inspect = (input: object): IAutoMovieCameraInspection.IResult =>
  classifyCameraInspection(input as IAutoMovieCameraInspection);

describe("classifyCameraInspection", (): void => {
  test("a subject outside the frustum has no applicable occlusion", (): void => {
    for (const framing of ["outside", "before-near", "past-far"])
      assert.deepEqual(inspect({ framing, pixels: { isolated: 4, visible: 1 } }).occlusion, { status: "not-applicable" });
  });

  test("pixels give the hidden fraction, judged against a limit in [0, 1]", (): void => {
    const pixels = { isolated: 4, visible: 1 };
    assert.deepEqual(inspect({ framing: "inside", pixels, maxOcclusionRatio: 0.5 }).occlusion, { status: "above-limit", pixels, ratio: 0.75 });
    assert.deepEqual(inspect({ framing: "inside", pixels, maxOcclusionRatio: 0.75 }).occlusion, { status: "within-limit", pixels, ratio: 0.75 });
    assert.deepEqual(inspect({ framing: "inside", pixels, maxOcclusionRatio: 2 }).occlusion, { status: "measured", pixels, ratio: 0.75 });
    assert.deepEqual(inspect({ framing: "inside", pixels }).occlusion, { status: "measured", pixels, ratio: 0.75 });
  });

  test("no isolated pixel is its own status", (): void => {
    assert.deepEqual(inspect({ framing: "inside", pixels: { isolated: 0, visible: 0 } }).occlusion, { status: "no-target-pixels" });
  });

  test("inconsistent pixels fall back to witnesses, then to unmeasured", (): void => {
    const samples = { blocked: 1, clear: 0 };
    assert.deepEqual(inspect({ framing: "inside", pixels: { isolated: 1, visible: 2 }, witnesses: samples }).occlusion, { status: "witnesses", samples });
    assert.deepEqual(inspect({ framing: "inside", witnesses: { blocked: 0, clear: 0 } }).occlusion, { status: "unmeasured" });
    assert.deepEqual(inspect({ framing: "inside", witnesses: { blocked: -1, clear: 3 } }).occlusion, { status: "unmeasured" });
  });
});
