import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { plantingPrepareResolvePreparedChainEffector } from "./plantingPrepareResolvePreparedChainEffector";

describe("plantingPrepareResolvePreparedChainEffector", () => {
  test("carries the effector offset through the lower bone's world frame", () => {
    const resolve = plantingPrepareResolvePreparedChainEffector({ effectorOffset: { x: 0, y: 0, z: 1 } });
    const effector = resolve({ bone: "leftLowerLeg", worldPosition: { x: 1, y: 2, z: 3 }, worldRotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } } as never);
    assert.ok(Math.abs(effector.x - 2) < 1e-12 && Math.abs(effector.y - 2) < 1e-12 && Math.abs(effector.z - 3) < 1e-12);
  });
});
