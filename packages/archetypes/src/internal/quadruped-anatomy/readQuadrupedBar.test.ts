import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readQuadrupedBar } from "./readQuadrupedBar";

function part(
  shape: { type: "capsule" | "cylinder"; radius: number; height: number },
  transform: IAutoMovieTransform | null,
): IAutoMovieModelPart {
  return {
    id: "bar",
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform,
  };
}

describe("readQuadrupedBar", (): void => {
  test("puts the ends half the height either way along an unrotated +Y", (): void => {
    for (const type of ["capsule", "cylinder"] as const)
      assert.deepEqual(
        readQuadrupedBar(
          part(
            { type, radius: 0.5, height: 2 },
            {
              translation: { x: 1, y: 2, z: 3 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          ),
        ),
        { from: { x: 1, y: 1, z: 3 }, to: { x: 1, y: 3, z: 3 }, radius: 0.5 },
      );
  });

  test("turns the axis with the part: a quarter turn about +X carries +Y to +Z", (): void => {
    const bar = readQuadrupedBar(
      part(
        { type: "capsule", radius: 0.25, height: 2 },
        {
          translation: { x: 1, y: 2, z: 3 },
          rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          scale: { x: 1, y: 1, z: 1 },
        },
      ),
    );
    for (const [actual, expected] of [
      [bar.from, { x: 1, y: 2, z: 2 }],
      [bar.to, { x: 1, y: 2, z: 4 }],
    ] as const) {
      assert.ok(Math.abs(actual.x - expected.x) < 1e-15);
      assert.ok(Math.abs(actual.y - expected.y) < 1e-15);
      assert.ok(Math.abs(actual.z - expected.z) < 1e-15);
    }
    assert.equal(bar.radius, 0.25);
  });

  test("refuses a part with no placement or no bar shape", (): void => {
    assert.throws(
      (): unknown =>
        readQuadrupedBar(part({ type: "capsule", radius: 1, height: 1 }, null)),
      RangeError,
    );
    assert.throws(
      (): unknown =>
        readQuadrupedBar({
          id: "ball",
          name: null,
          geometry: { type: "primitive", shape: { type: "sphere", radius: 1 } },
          material: null,
          attachedBone: null,
          transform: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        }),
      RangeError,
    );
  });
});
