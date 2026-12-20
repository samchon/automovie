import { prepareClampJointRom } from "../joint-rom/prepareClampJointRom";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointAxes, IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";

import { prepareMissed } from "./prepareMissed";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const CONSTRAINT = {
  flexion: { min: -30, max: 30 },
  abduction: { min: -20, max: 20 },
  twist: null,
};

describe("prepareMissed", (): void => {
  const projector = AutoMovieGeometryMotionJointProjection.prepare({
    domain: { bone: "leftHand", constraint: CONSTRAINT },
    basis: BASIS,
    clamp: prepareClampJointRom("leftHand", CONSTRAINT),
  });
  const compose = AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis(BASIS);

  test("measures residual radians beyond clamped wrist limits and omits or detaches projection by mode", (): void => {
    const unpaired = prepareMissed(projector, undefined, compose, false);
    const paired = prepareMissed(projector, projector.withQuaternion, compose, true);

    // 50° flexion clamps to 30° flexion -> residual angle is 20° = pi / 9 radians.
    const demand = prepareAxisAngle(BASIS.flexion)(50);
    const solo = unpaired(demand);
    assert.equal(solo.projection, undefined);
    assert.ok(Math.abs(solo.miss - (20 * Math.PI) / 180) <= 1e-12);

    const withProj = paired(demand);
    assert.ok(Math.abs(withProj.miss - (20 * Math.PI) / 180) <= 1e-12);
    assert.ok(withProj.projection !== undefined);
    assert.equal(withProj.projection.local, demand);
    assert.ok(Math.abs(withProj.projection.joint.flexion! - 30) <= 1e-9);

    // Mutating the returned projection joint cannot corrupt a subsequent query.
    (withProj.projection.joint as IAutoMovieJointPose).flexion = -999;
    assert.ok(Math.abs(paired(demand).projection!.joint.flexion! - 30) <= 1e-9);
  });
});
