import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IHumanMaterialContactPair } from "../material-contact/geometry/IHumanMaterialContactPair";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bears } from "./bears";

describe("bears", (): void => {
  const material = (clearance: number): IAutoMovieMotionHumanContactWindow.IMaterial => ({
    bone: "hips",
    point: { x: 0, y: 0.5, z: 0 },
    normal: { x: 0, y: -1, z: 0 },
    clearance,
  });
  const pair = (clearance: number): IHumanMaterialContactPair => ({
    first: material(clearance),
    second: material(0),
  });

  test("bears the pelvis when both thighs touch it within the bearing gap, either side", (): void => {
    assert.equal(bears([pair(0), pair(0.002)]), true);
    assert.equal(bears([pair(-0.002), pair(0.002)]), true);
  });

  test("does not bear when a thigh stands clear or sinks in by more than the gap", (): void => {
    // The seated bearing gap is a centimetre (provisional).
    assert.equal(bears([pair(0), pair(0.05)]), false);
    assert.equal(bears([pair(-0.05), pair(0)]), false);
  });

  test("needs both thighs", (): void => {
    assert.equal(bears([pair(0)]), false);
    assert.equal(bears([]), false);
  });
});
