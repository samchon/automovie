import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normQuadrupedBarrel } from "./normQuadrupedBarrel";

describe("normQuadrupedBarrel", (): void => {
  const section = { halfWidth: 0.25, halfDepth: 0.5 };
  const lateral = { x: 0, y: 0, z: 1 };

  test("is one on the flank, the back and an oval point between", (): void => {
    assert.equal(normQuadrupedBarrel(section, { x: 0, y: 0, z: 0.25 }, lateral), 1);
    assert.equal(normQuadrupedBarrel(section, { x: 0, y: -0.5, z: 0 }, lateral), 1);
    assert.equal(normQuadrupedBarrel(section, { x: 0.5, y: 0, z: 0 }, lateral), 1);
    const t: number = 0.6;
    const oval = { x: 0.5 * Math.sin(t), y: 0, z: 0.25 * Math.cos(t) };
    assert.ok(Math.abs(normQuadrupedBarrel(section, oval, lateral) - 1) < 1e-15);
  });

  test("scales linearly with the offset", (): void => {
    assert.equal(normQuadrupedBarrel(section, { x: 0, y: 0.125, z: 0.0625 }, lateral), Math.hypot(0.25, 0.25));
    assert.equal(normQuadrupedBarrel(section, { x: 0, y: 0, z: 0 }, lateral), 0);
  });
});
