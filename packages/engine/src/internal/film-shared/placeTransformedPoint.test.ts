import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeTransformedPoint } from "./placeTransformedPoint";

describe("placeTransformedPoint", (): void => {
  test("scales, then rotates, then translates", (): void => {
    // A quarter turn about +z maps (x, y) to (-y, x). The local point
    // (1, 2, 3) scales to (2, 6, 0.75), turns to (-6, 2, 0.75) and moves by
    // (10, 20, 30).
    const s: number = Math.SQRT1_2;
    const placed = placeTransformedPoint(
      {
        translation: { x: 10, y: 20, z: 30 },
        rotation: { x: 0, y: 0, z: s, w: s },
        scale: { x: 2, y: 3, z: 0.25 },
      },
      { x: 1, y: 2, z: 3 },
    );
    assert.ok(Math.abs(placed.x - 4) < 1e-12);
    assert.ok(Math.abs(placed.y - 22) < 1e-12);
    assert.ok(Math.abs(placed.z - 30.75) < 1e-12);
  });

  test("the identity transform keeps the point", (): void => {
    assert.deepEqual(
      placeTransformedPoint(
        {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        { x: 1.5, y: -2, z: 0.25 },
      ),
      { x: 1.5, y: -2, z: 0.25 },
    );
  });
});
