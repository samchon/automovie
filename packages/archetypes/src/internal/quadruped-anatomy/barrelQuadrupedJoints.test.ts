import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IQuadrupedBarrelBar } from "./IQuadrupedBarrelBar";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { barrelQuadrupedJoints } from "./barrelQuadrupedJoints";

const PART: IAutoMovieModelPart = {
  id: "trunk",
  name: null,
  geometry: { type: "primitive", shape: { type: "sphere", radius: 1 } },
  material: null,
  attachedBone: null,
  transform: null,
};

function posed(
  length: number,
  scale: { x: number; y: number; z: number },
): IQuadrupedBarrelBar {
  return {
    from: { x: 0, y: 1, z: 0.5 },
    to: { x: 0, y: 1, z: -0.5 },
    length,
    section: { halfWidth: 0.3, halfDepth: 0.4 },
    frame: {
      translation: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale,
    },
  };
}

describe("barrelQuadrupedJoints", (): void => {
  test("takes the published barrel's axis span and frame", (): void => {
    const barrel = posed(1, { x: 1, y: 1, z: 1 });
    assert.deepEqual(barrelQuadrupedJoints(PART, barrel), {
      height: 1,
      from: barrel.from,
      to: barrel.to,
      frame: barrel.frame,
    });
  });

  test("refuses an attached part, an empty axis and a scaled frame", (): void => {
    const unit = { x: 1, y: 1, z: 1 };
    assert.throws(
      (): unknown =>
        barrelQuadrupedJoints({ ...PART, attachedBone: "hips" }, posed(1, unit)),
      RangeError,
    );
    assert.throws(
      (): unknown => barrelQuadrupedJoints(PART, posed(0, unit)),
      RangeError,
    );
    assert.throws(
      (): unknown =>
        barrelQuadrupedJoints(PART, posed(1, { x: 1, y: 1, z: 0.5 })),
      RangeError,
    );
  });
});
