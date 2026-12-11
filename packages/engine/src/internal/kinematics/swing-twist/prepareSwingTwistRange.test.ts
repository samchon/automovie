import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { DEFAULT_HUMANOID_ROM } from "../../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { humanoidSwingTwistRange } from "./humanoidSwingTwistRange";
import { prepareSwingTwistRange } from "./prepareSwingTwistRange";
import { swingTwistRangeOf } from "./swingTwistRangeOf";

describe("prepareSwingTwistRange", () => {
  const constraint: IAutoMovieJointConstraint = DEFAULT_HUMANOID_ROM.leftUpperArm!;
  const frame = swingTwistRangeOf("leftUpperArm")!;
  const canonical = humanoidSwingTwistRange("leftUpperArm", constraint)!;

  test("returns the canonical humanoid range for its own frame and constraint", () => {
    assert.equal(prepareSwingTwistRange("leftUpperArm", frame, constraint), canonical);
  });

  test("keeps the calibrated envelope for an independently reconstructed clinical basis", () => {
    const copied = prepareSwingTwistRange("leftUpperArm", {
      axes: structuredClone(frame.axes),
      frame: frame.frame,
    }, constraint);
    assert.notEqual(copied.axes, frame.axes);
    assert.deepEqual(copied.region.table, canonical.region.table);
  });

  test("admits an equivalent shoulder constraint and preserves an authored rotated range", () => {
    const copied = structuredClone(constraint);
    const retained = prepareSwingTwistRange("leftUpperArm", {
      axes: structuredClone(frame.axes),
      frame: frame.frame,
    }, copied);
    assert.equal(retained.region.constraint, copied);
    assert.deepEqual(retained.region.table, canonical.region.table);

    const quarter = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const axes = {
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
    const rig = prepareSwingTwistRange("leftUpperArm", { axes, frame: frame.frame }, wider);
    assert.equal(rig.region.constraint, wider);
    assert.equal(rig.region.greatest, 160);
  });

  test("reads the measured direction envelope on both calibrated shoulders", () => {
    const right = humanoidSwingTwistRange("rightUpperArm", DEFAULT_HUMANOID_ROM.rightUpperArm!)!;
    // Independent spherical coordinates from Chen's Table 3.3 envelope.
    const expected = [
      [0, 80.7060311], [45, 115.8509354], [90, 131.9287691],
      [180, 78.4499902], [270, 60.8779515],
    ];
    for (const [ray, radius] of expected)
      assert.ok(Math.abs(canonical.region.table[ray!]! - radius!) < 1e-5, `ray ${ray}`);
    assert.ok(canonical.region.greatest > 130 && canonical.region.greatest < 180);
    for (const [ray, radius] of canonical.region.table.entries())
      assert.ok(Math.abs(radius - right.region.table[(540 - ray) % 360]!) < 1e-5, `mirrored ray ${ray}`);
  });

  test("prepares a separate region for a tighter reach on the same basis", () => {
    const narrowed: IAutoMovieJointConstraint = { ...constraint, swingTwist: { ...constraint.swingTwist!, reach: 60 } };
    const rig = prepareSwingTwistRange("leftUpperArm", frame, narrowed);
    assert.equal(rig.swing, canonical.swing);
    assert.equal(rig.region.constraint, narrowed);
    assert.ok(Math.max(...rig.region.table) <= 60);
    assert.ok(canonical.region.greatest > 60);
  });
});
