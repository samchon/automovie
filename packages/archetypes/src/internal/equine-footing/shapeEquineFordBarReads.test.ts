import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shapeEquineFordBarReads } from "./shapeEquineFordBarReads";

function part(geometry: IAutoMovieModelPart["geometry"]): IAutoMovieModelPart {
  return {
    id: "leftForeCannon",
    name: "cannon",
    material: "skin",
    attachedBone: null,
    geometry,
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

describe("shapeEquineFordBarReads", (): void => {
  test("reads a capsule's and a cylinder's radius and length", (): void => {
    assert.deepEqual(
      shapeEquineFordBarReads(
        part({
          type: "primitive",
          shape: { type: "capsule", radius: 0.03, height: 0.25 },
        }),
      ),
      { capsule: true, radius: 0.03, height: 0.25 },
    );
    assert.deepEqual(
      shapeEquineFordBarReads(
        part({
          type: "primitive",
          shape: { type: "cylinder", radius: 0.04, height: 0.5 },
        }),
      ),
      { capsule: false, radius: 0.04, height: 0.5 },
    );
  });

  test("refuses a part that is no bar", (): void => {
    assert.throws(
      (): unknown =>
        shapeEquineFordBarReads(
          part({ type: "primitive", shape: { type: "sphere", radius: 0.1 } }),
        ),
      RangeError,
    );
  });
});
