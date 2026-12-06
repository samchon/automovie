import { assert, describe, test } from "../../../../../test/src/support/unit";
import { roundedBox } from "./roundedBox";

describe("roundedBox", (): void => {
  const box = {
    min: { x: 2, y: 0, z: -1 },
    max: { x: 4, y: 3, z: 1 },
  };

  test("expands a plan rectangle by radius along rays through faces and rounded corners", (): void => {
    // Centre ray z = 0 along +X enters expanded box [1.5, 4.5] at t = 1.5 and exits at t = 4.5.
    const centre = roundedBox({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, box, 0.5)!;
    assert.ok(centre !== null);
    assert.ok(Math.abs(centre.start - 1.5) <= 1e-12);
    assert.ok(Math.abs(centre.end - 4.5) <= 1e-12);

    // Grazing ray at z = 1.3 (0.3 m past max.z = 1) with radius 0.5 clips the rounded edge by ±0.4 around [2, 4] -> [1.6, 4.4]!
    const cornerClip = roundedBox({ x: 0, y: 1, z: 1.3 }, { x: 1, y: 0, z: 0 }, box, 0.5)!;
    assert.ok(cornerClip !== null);
    assert.ok(Math.abs(cornerClip.start - 1.6) <= 1e-12);
    assert.ok(Math.abs(cornerClip.end - 4.4) <= 1e-12);

    // Ray at z = 1.6 lies beyond max.z + radius = 1.5 -> null.
    assert.equal(roundedBox({ x: 0, y: 1, z: 1.6 }, { x: 1, y: 0, z: 0 }, box, 0.5), null);
  });
});
