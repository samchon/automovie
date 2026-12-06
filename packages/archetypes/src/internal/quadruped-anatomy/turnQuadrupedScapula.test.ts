import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { glenoidQuadrupedScapula } from "./glenoidQuadrupedScapula";
import { turnQuadrupedScapula } from "./turnQuadrupedScapula";

describe("turnQuadrupedScapula", (): void => {
  const joint = { pivot: { x: 0, y: 1, z: 0 }, glenoid: { x: 0, y: 0, z: 0 } };

  test("measures a quarter turn about +X from the downward rest offset", (): void => {
    assert.equal(turnQuadrupedScapula(joint, { y: 0, z: 1 }), -Math.PI / 2);
    assert.equal(turnQuadrupedScapula(joint, { y: 0, z: -3 }), Math.PI / 2);
    assert.equal(turnQuadrupedScapula(joint, { y: -2, z: 0 }), 0);
  });

  test("is the inverse of turning the joint", (): void => {
    for (const angle of [-2.5, -0.4, 0.1, 1.3]) {
      const moved = glenoidQuadrupedScapula(joint, angle);
      const turn: number = turnQuadrupedScapula(joint, { y: moved.y - 1, z: moved.z });
      assert.ok(Math.abs(turn - angle) < 1e-15, `${angle}`);
    }
  });
});
