import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ringQuadrupedBarrel } from "./ringQuadrupedBarrel";

describe("ringQuadrupedBarrel", (): void => {
  const section = { halfWidth: 0.3, halfDepth: 0.4 };

  test("puts the flank and the back on the full oval at the ring's height", (): void => {
    assert.deepEqual(ringQuadrupedBarrel(section, 1, 0, 0.7), { x: 0.3, y: 0.7, z: 0 });
    assert.deepEqual(ringQuadrupedBarrel(section, 1, 8, -0.7), { x: -0, y: -0.7, z: 0.4 });
  });

  test("shrinks both semi-axes by the ring's share", (): void => {
    assert.deepEqual(ringQuadrupedBarrel(section, 0.5, 16, 0), { x: -0.15, y: 0, z: -0 });
    assert.deepEqual(ringQuadrupedBarrel(section, 0.5, 24, 0), { x: 0, y: 0, z: -0.2 });
  });
});
