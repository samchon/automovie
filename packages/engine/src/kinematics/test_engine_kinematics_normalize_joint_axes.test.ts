import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieJointAxes } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { vclose } from "../../../../test/src/features/internal/vclose";

/** Orthogonal axes of lengths 2, 3 and 4. */
const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 2, y: 0, z: 0 },
  abduction: { x: 0, y: 3, z: 0 },
  twist: { x: 0, y: 0, z: 4 },
  twistPlacement: "distal",
  rotationOrder: "flexion-abduction-twist",
};

export function test_engine_kinematics_normalize_joint_axes(): void {
  const expected: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
    twistPlacement: "distal",
    rotationOrder: "flexion-abduction-twist",
  };
  checkBasis("unit axes", BASIS, expected);
  assert.ok(
    throwsError(() => AutoMovieEngineKinematics.normalizeJointAxes({ ...BASIS, twist: { x: 0, y: 0, z: 0 } }, "joint"), "joint.twist"),
    "a zero axis",
  );

  // 3. Read twice unchanged.
  const record: IAutoMovieJointAxes = {
    flexion: { ...BASIS.flexion },
    abduction: { ...BASIS.abduction },
    twist: { ...BASIS.twist },
    twistPlacement: "distal",
    rotationOrder: "flexion-abduction-twist",
  };
  checkBasis("first read", record, expected);
  checkBasis("unchanged record", record, expected);

  // 4. Changed in place, read again.
  record.twist.z = -5;
  delete record.twistPlacement;
  delete record.rotationOrder;
  checkBasis("the changed record reads its new values", record, {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: -1 },
  });

  // 5. Broken in place, refused again.
  record.twist = { x: 0, y: 0, z: 0 };
  assert.ok(
    throwsError(() => AutoMovieEngineKinematics.normalizeJointAxes(record, "again"), "again.twist"),
    "the broken record is refused under its new caller's path",
  );
}

/** Compare unit directions against literal axes and keep metadata exact. */
function checkBasis(
  label: string,
  input: IAutoMovieJointAxes,
  expected: IAutoMovieJointAxes,
): void {
  const actual: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(input, "joint");
  assert.ok(
    vclose(actual.flexion, expected.flexion, 1e-12) &&
    vclose(actual.abduction, expected.abduction, 1e-12) &&
    vclose(actual.twist, expected.twist, 1e-12) &&
    actual.twistPlacement === expected.twistPlacement &&
    actual.rotationOrder === expected.rotationOrder,
    label,
  );
}
