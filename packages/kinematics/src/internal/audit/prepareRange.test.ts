import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryHumanoidRomOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigOperations,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import type { IAutoMovieJointAxes, IAutoMovieJointPose, IAutoMoviePerformanceReader, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareRange } from "./prepareRange";

test("a ball that states its own axes is audited against the border it is clamped to", () => {
  const own: IAutoMovieJointAxes = AutoMovieGeometryHumanoidJointAxes.leftUpperArm!;
  const quarter = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const skeleton: IAutoMovieSkeleton = { id: "actor", bones: [{
    bone: "leftUpperArm", parent: null, rest: AutoMovieGeometryTransform.identity(),
    constraint: AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_ROM.leftUpperArm!,
    axes: {
      ...own,
      flexion: AutoMovieGeometryQuaternion.rotateVector(quarter, own.flexion),
      abduction: AutoMovieGeometryQuaternion.rotateVector(quarter, own.abduction),
      twist: AutoMovieGeometryQuaternion.rotateVector(quarter, own.twist),
    },
  }] };
  const clamp = AutoMovieGeometryRigOperations.prepareClampJointToSkeleton(skeleton);
  const audit = prepareRange(skeleton);
  const beyond = (joint: IAutoMovieJointPose): number => {
    // The audit reads the joints of the pose alone.
    const row = { motion: { pose: { skeleton: "actor", root: null, joints: [joint] } } } as unknown as IAutoMoviePerformanceReader.ISubject;
    return audit(row)!.value;
  };
  let moved: number = 0;
  for (let flexion: number = -180; flexion <= 180; flexion += 30)
    for (let abduction: number = -80; abduction <= 80; abduction += 20) {
      const joint: IAutoMovieJointPose = { bone: "leftUpperArm", flexion, abduction, twist: 10 };
      const kept: IAutoMovieJointPose = clamp(joint);
      const stays: boolean = (["flexion", "abduction", "twist"] as const).every((axis) => Math.abs(kept[axis]! - joint[axis]!) < 1e-6);
      if (!stays) ++moved;
      assert.equal(beyond(joint) < 1e-6, stays, `${flexion}, ${abduction} lies ${beyond(joint)} outside`);
      assert.ok(beyond(kept) < 1e-6, `${flexion}, ${abduction} is clamped ${beyond(kept)} outside`);
    }
  assert.ok(moved > 0 && moved < 13 * 9);
});
