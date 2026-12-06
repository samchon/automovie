import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readJointBasisHandedness } from "./readJointBasisHandedness";

describe("readJointBasisHandedness", () => {
  test("keeps a right-handed basis's own twist axis", () => {
    const twist = { x: 0, y: 0, z: 1 };
    const read = readJointBasisHandedness({
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist,
    });
    assert.equal(read.handed, 1);
    assert.equal(read.twistAxis, twist);
  });

  test("negates a left-handed basis's twist axis", () => {
    const read = readJointBasisHandedness({
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: -1 },
    });
    assert.equal(read.handed, -1);
    assert.deepEqual(read.twistAxis, { x: -0, y: -0, z: 1 });
  });
});
