import type { IAutoMovieJointAxes, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { basisOf } from "./basisOf";

const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const scale = (v: IAutoMovieVector3, s: number): IAutoMovieVector3 => ({ x: v.x * s, y: v.y * s, z: v.z * s });

describe("basisOf", () => {
  test("returns an orthonormal default basis when the axes are omitted", () => {
    const { flexion, abduction, twist }: IAutoMovieJointAxes = basisOf(undefined);
    for (const axis of [flexion, abduction, twist]) assert.ok(Math.abs(dot(axis, axis) - 1) < 1e-15);
    assert.ok(Math.abs(dot(flexion, abduction)) < 1e-15);
    assert.ok(Math.abs(dot(abduction, twist)) < 1e-15);
    assert.ok(Math.abs(dot(twist, flexion)) < 1e-15);
  });

  test("normalizes given axes of any length back to the unit basis", () => {
    const unit: IAutoMovieJointAxes = basisOf(undefined);
    const scaled: IAutoMovieJointAxes = basisOf({
      flexion: scale(unit.flexion, 3),
      abduction: scale(unit.abduction, 0.5),
      twist: scale(unit.twist, 2),
    });
    for (const axis of ["flexion", "abduction", "twist"] as const)
      assert.ok(Math.abs(dot(scaled[axis], unit[axis]) - 1) < 1e-15, axis);
  });
});
