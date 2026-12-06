import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareClinicalJointAngles } from "./prepareClinicalJointAngles";
import { prepareReadRigJointAngle } from "./prepareReadRigJointAngle";

describe("prepareClinicalJointAngles", () => {
  test("lifts each framed axis by clinical = sign * rig + neutral and passes the others", () => {
    const lift = prepareClinicalJointAngles({ flexion: { sign: -1, neutral: 10 }, twist: { sign: 1, neutral: -5 } });
    assert.deepEqual(lift({ flexion: -90, abduction: 12, twist: 30 }), { flexion: 100, abduction: 12, twist: 25 });
  });

  test("inverts the rig reading on every axis", () => {
    const frame = { flexion: { sign: -1 as const, neutral: 10 }, abduction: { sign: -1 as const, neutral: -3 }, twist: { sign: 1 as const, neutral: 7 } };
    const clinical = { flexion: 37, abduction: -21, twist: 64 };
    const rig = {
      flexion: prepareReadRigJointAngle("flexion", frame.flexion)(clinical),
      abduction: prepareReadRigJointAngle("abduction", frame.abduction)(clinical),
      twist: prepareReadRigJointAngle("twist", frame.twist)(clinical),
    };
    assert.deepEqual(prepareClinicalJointAngles(frame)(rig), clinical);
  });

  test("is the identity without a frame", () => {
    assert.deepEqual(prepareClinicalJointAngles(undefined)({ flexion: 1, abduction: 2, twist: 3 }), { flexion: 1, abduction: 2, twist: 3 });
  });
});
