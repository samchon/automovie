import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { jointVector } from "./jointVector";

describe("jointVector", () => {
  test("maps flexion, abduction and twist to x, y and z", () => {
    assert.deepEqual(jointVector({ bone: "leftLowerArm", flexion: 30, abduction: -10, twist: 5 }), { x: 30, y: -10, z: 5 });
  });

  test("reads every neutral (null) angle as zero", () => {
    assert.deepEqual(jointVector({ bone: "leftLowerArm", flexion: null, abduction: null, twist: null }), { x: 0, y: 0, z: 0 });
    assert.deepEqual(jointVector({ bone: "leftLowerArm", flexion: null, abduction: 12, twist: null }), { x: 0, y: 12, z: 0 });
  });
});
