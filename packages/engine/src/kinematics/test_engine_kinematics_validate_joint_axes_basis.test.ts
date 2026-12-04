import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieJointAxes } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

/** Orthogonal axes of unequal length. */
const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 2, y: 0, z: 0 },
  abduction: { x: 0, y: 3, z: 0 },
  twist: { x: 0, y: 0, z: 4 },
};

export function test_engine_kinematics_validate_joint_axes_basis(): void {
  assert.deepEqual(
    AutoMovieEngineKinematics.validateJointAxesBasis(BASIS, "joint").length,
    0,
    "an orthogonal basis",
  );
  assert.deepEqual(
    AutoMovieEngineKinematics.validateJointAxesBasis({ ...BASIS, flexion: { x: 0, y: 0, z: 0 } }, "joint").map((issue: {
    path: string;
}): string => issue.path),
    ["joint.flexion"],
    "a zero axis",
  );
  assert.deepEqual(
    AutoMovieEngineKinematics.validateJointAxesBasis({ ...BASIS, twist: { x: 0, y: 1, z: 1 } }, "joint").map((issue: {
    path: string;
}): string => issue.path),
    ["joint.twist"],
    "a slanted axis",
  );
  assert.deepEqual(
    AutoMovieEngineKinematics.validateJointAxesBasis({
    ...BASIS,
    rotationOrder: "flexion-abduction-twist",
    twistPlacement: "proximal",
}, "joint").map((issue: {
    path: string;
}): string => issue.path),
    ["joint.twistPlacement"],
    "proximal twist under the fixed order",
  );
}
