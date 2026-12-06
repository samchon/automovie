import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitQuadrupedJoints } from "./admitQuadrupedJoints";

const PLACED: IAutoMovieTransform = {
  translation: { x: 0.1, y: 0.5, z: -0.25 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function part(
  shape: IAutoMoviePrimitiveShape,
  transform: IAutoMovieTransform | null = PLACED,
): IAutoMovieModelPart {
  return {
    id: "leftForeUpper",
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform,
  };
}

describe("admitQuadrupedJoints", (): void => {
  test("reads the cylindrical span's ends and copies the frame", (): void => {
    const source = part({ type: "capsule", radius: 0.05, height: 0.5 });
    const bar = admitQuadrupedJoints(source);
    assert.deepEqual(bar, {
      height: 0.5,
      from: { x: 0.1, y: 0.25, z: -0.25 },
      to: { x: 0.1, y: 0.75, z: -0.25 },
      frame: PLACED,
    });
    assert.notEqual(bar.frame, PLACED);
    assert.notEqual(bar.frame.translation, PLACED.translation);
  });

  test("refuses a non-bar, an unplaced or attached part, a scaled frame and a non-unit rotation", (): void => {
    const cylinder: IAutoMoviePrimitiveShape = {
      type: "cylinder",
      radius: 0.05,
      height: 0.5,
    };
    const attached: IAutoMovieModelPart = {
      ...part(cylinder),
      attachedBone: "hips",
    };
    for (const bad of [
      part({ type: "sphere", radius: 0.05 }),
      part(cylinder, null),
      attached,
      part(cylinder, { ...PLACED, scale: { x: 1, y: 2, z: 1 } }),
      part(cylinder, { ...PLACED, rotation: { x: 0, y: 0, z: 0, w: 1.001 } }),
    ])
      assert.throws((): unknown => admitQuadrupedJoints(bad), RangeError);
  });
});
