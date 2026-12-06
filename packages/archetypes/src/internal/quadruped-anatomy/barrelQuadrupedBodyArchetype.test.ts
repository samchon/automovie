import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { barrelQuadrupedBodyArchetype } from "./barrelQuadrupedBodyArchetype";

describe("barrelQuadrupedBodyArchetype", (): void => {
  // Back 1.4 m, trunk 1 m, the barrel 0.4 m deep, the quarters 0.3 m behind and above its rear.
  const rig = {
    back: 1.4,
    trunk: 1,
    barrel: { halfWidth: 0.3, halfDepth: 0.4 },
    quarters: { x: 0, y: 1.4, z: -0.8 },
  };

  test("runs the trunk the whole trunk length under the back", (): void => {
    const barrel = barrelQuadrupedBodyArchetype(rig);
    assert.ok(Math.abs(barrel.trunk.length - 1) <= 1e-12);
    assert.deepEqual(barrel.trunk.section, rig.barrel);
  });

  test("runs the hindquarters from the trunk's rear to the quarters", (): void => {
    const barrel = barrelQuadrupedBodyArchetype(rig);
    // From (0, 1.0, -0.5) to (0, 1.4, -0.8): a 0.3-0.4-0.5 triangle.
    assert.ok(Math.abs(barrel.hindquarters.length - 0.5) <= 1e-12);
    assert.deepEqual(barrel.hindquarters.section, rig.barrel);
  });

  test("copies the section, sharing none of the rig's", (): void => {
    const barrel = barrelQuadrupedBodyArchetype(rig);
    assert.notEqual(barrel.trunk.section, rig.barrel);
    assert.notEqual(barrel.hindquarters.section, rig.barrel);
  });
});
