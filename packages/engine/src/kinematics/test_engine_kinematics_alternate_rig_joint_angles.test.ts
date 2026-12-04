import { AutoMovieEngineKinematics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_alternate_rig_joint_angles(): void {
  const rig = { flexion: 10, abduction: 20, twist: 30 };

  // 1.
  assert.deepEqual(
    AutoMovieEngineKinematics.alternateRigJointAngles(rig, "distal", 1),
    {
    flexion: 170,
    abduction: 200,
    twist: 210,
},
    "distal",
  );

  // 2.
  assert.deepEqual(
    AutoMovieEngineKinematics.alternateRigJointAngles(rig, "proximal", 1),
    { flexion: 190, abduction: 160, twist: 210 },
    "proximal",
  );
  assert.deepEqual(
    AutoMovieEngineKinematics.alternateRigJointAngles(rig, undefined, 1),
    {
    flexion: 190,
    abduction: 160,
    twist: 210,
},
    "absent",
  );

  // 3.
  assert.deepEqual(
    AutoMovieEngineKinematics.alternateRigJointAngles(rig, "distal", -1).twist,
    -150,
    "left",
  );
}
