import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { alternateRigJointAngles } from "./alternateRigJointAngles";

describe("alternateRigJointAngles", (): void => {
  test("reflects flexion and abduction through a half turn for a distal twist", (): void => {
    assert.deepEqual(alternateRigJointAngles({ flexion: 30, abduction: -10, twist: 5 }, "distal", 1), {
      flexion: 150,
      abduction: 170,
      twist: 185,
    });
  });

  test("adds the half turn to flexion for a proximal or default twist, with the handed twist", (): void => {
    assert.deepEqual(alternateRigJointAngles({ flexion: 30, abduction: -10, twist: 5 }, undefined, -1), {
      flexion: 210,
      abduction: 190,
      twist: -175,
    });
  });

  test("treats an explicit proximal twist as the default", (): void => {
    const source = { flexion: 15, abduction: -30, twist: 45 };
    assert.deepEqual(alternateRigJointAngles(source, "proximal", 1), alternateRigJointAngles(source, undefined, 1));
    assert.deepEqual(alternateRigJointAngles(source, "proximal", 1), { flexion: 195, abduction: 210, twist: 225 });
  });
});
