import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admittedSupportPosture } from "./admittedSupportPosture";

const BEFORE: IAutoMovieMotionHumanPosture = {
  root: { x: 2, y: 3, z: 4 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  limbs: {},
  joints: { spine: [1, 2, 3], head: undefined },
};

/** The same pose as `BEFORE`, built apart, with its joints listed in another order. */
const IDENTICAL: IAutoMovieMotionHumanPosture = {
  ...BEFORE,
  root: { ...BEFORE.root },
  joints: { head: undefined, spine: [1, 2, 3] },
};

describe("admittedSupportPosture", () => {
  test("keeps the entered key for a structurally equal certified key", () => {
    assert.equal(admittedSupportPosture(BEFORE, IDENTICAL), BEFORE);
  });

  test("returns the certified key when a root, an angle or a joint name differs", () => {
    // Equal counts of undefined joint entries must not hide a renamed joint.
    const changed: IAutoMovieMotionHumanPosture[] = [
      { ...IDENTICAL, root: { ...IDENTICAL.root, z: 5 } },
      { ...IDENTICAL, joints: { ...IDENTICAL.joints, spine: [1, 2, 4] } },
      { ...IDENTICAL, joints: { spine: [1, 2, 3], neck: undefined } },
    ];
    for (const certified of changed)
      assert.equal(admittedSupportPosture(BEFORE, certified), certified);
  });
});
