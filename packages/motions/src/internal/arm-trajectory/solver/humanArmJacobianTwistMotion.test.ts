import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanArmJacobianTwistMotion } from "./humanArmJacobianTwistMotion";

describe("humanArmJacobianTwistMotion", () => {
  test("moves the origin in millimetres per unit and keeps the turn rate as it is", () => {
    const motion = humanArmJacobianTwistMotion({
      linear: { x: 0.25, y: -0.5, z: 0.002 },
      angular: { x: 0.1, y: -2, z: 3 },
    });
    assert.deepEqual(motion.origin, { x: 250, y: -500, z: 2 });
    assert.deepEqual(motion.omega, { x: 0.1, y: -2, z: 3 });
  });
});
