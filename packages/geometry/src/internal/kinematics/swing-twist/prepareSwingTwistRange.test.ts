import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { gatedRange } from "../../joint-rom/gatedRange";
import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { LEVEL_ARM_RANGE } from "../../test/pose/LEVEL_ARM_RANGE";
import { prepareSwingTwistRange } from "./prepareSwingTwistRange";

describe("prepareSwingTwistRange", (): void => {
  const constraint: IAutoMovieJointConstraint = LEVEL_ARM_RANGE;
  const frame: IAutoMovieJointRotationFrame = { axes: constraint.swingTwist!.axes!, frame: constraint.swingTwist!.frame };
  const canonical: IAutoMoviePreparedJointRotationFrame = gatedRange(constraint)!;

  test("returns the range that the constraint states for its own frame", (): void => {
    assert.equal(prepareSwingTwistRange(frame, constraint), canonical);
  });

  test("keeps the calibrated envelope for an independently reconstructed clinical basis", (): void => {
    const copied: IAutoMoviePreparedJointRotationFrame = prepareSwingTwistRange({
      axes: structuredClone(frame.axes),
      frame: frame.frame,
    }, constraint);
    assert.notEqual(copied.axes, frame.axes);
    assert.deepEqual(copied.region.table, canonical.region.table);
  });

  test("admits an equivalent shoulder constraint and preserves an authored rotated range", (): void => {
    const copied: IAutoMovieJointConstraint = structuredClone(constraint);
    const retained: IAutoMoviePreparedJointRotationFrame = prepareSwingTwistRange({
      axes: structuredClone(frame.axes),
      frame: frame.frame,
    }, copied);
    assert.equal(retained.region.constraint, copied);
    assert.deepEqual(retained.region.table, canonical.region.table);

    const quarter: IAutoMovieQuaternion = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const axes: IAutoMovieJointAxes = {
      ...frame.axes,
      flexion: rotateVector(quarter, frame.axes.flexion),
      abduction: rotateVector(quarter, frame.axes.abduction),
      twist: rotateVector(quarter, frame.axes.twist),
    };
    const wider: IAutoMovieJointConstraint = {
      flexion: { min: -180, max: 180 },
      abduction: { min: -180, max: 180 },
      twist: { min: -180, max: 180 },
      swingDeg: 180,
      swingTwist: { twist: { min: -180, max: 180 }, reach: 160 },
    };
    const rig: IAutoMoviePreparedJointRotationFrame = prepareSwingTwistRange({ axes, frame: frame.frame }, wider);
    assert.equal(rig.region.constraint, wider);
    assert.equal(rig.region.greatest, 160);
  });

  test("reads the stated border on every ray, linear between its entries", (): void => {
    const { table, greatest } = canonical.region;
    for (const [ray, radius] of [[0, 150], [45, 135], [90, 120], [135, 110], [180, 100], [270, 120], [315, 135]] as const)
      assert.ok(Math.abs(table[ray]! - radius) < 1e-9, `ray ${ray}`);
    assert.equal(greatest, 150);
  });

  test("prepares a separate region for a tighter reach on the same basis", (): void => {
    const narrowed: IAutoMovieJointConstraint = { ...constraint, swingTwist: { ...constraint.swingTwist!, reach: 60 } };
    const rig: IAutoMoviePreparedJointRotationFrame = prepareSwingTwistRange(frame, narrowed);
    assert.deepEqual(rig.swing, canonical.swing);
    assert.equal(rig.region.constraint, narrowed);
    assert.ok(Math.max(...rig.region.table) <= 60);
    assert.ok(canonical.region.greatest > 60);
  });
});
