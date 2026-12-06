import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareQuadrupedFootingOverlap } from "./prepareQuadrupedFootingOverlap";

// A 1 x 0.5 x 0.25 m box's lowest surface under a transform: its centre's
// height less the half-extents projected on the transform's down axis.
function box(transform: IAutoMovieTransform): number {
  const half = { x: 0.5, y: 0.25, z: 0.125 };
  const rotate = (x: number, y: number, z: number): number =>
    AutoMovieEngineQuaternion.rotateVector(transform.rotation, { x, y, z }).y;
  return (
    transform.translation.y -
    Math.abs(rotate(half.x, 0, 0)) -
    Math.abs(rotate(0, half.y, 0)) -
    Math.abs(rotate(0, 0, half.z))
  );
}

function at(x: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

describe("prepareQuadrupedFootingOverlap", (): void => {
  test("meets a patch the box's extent enters on both axes", (): void => {
    // The box spans x in [1.5, 2.5] and z in [-0.125, 0.125].
    const overlaps = prepareQuadrupedFootingOverlap(box, at(2, 0));
    assert.equal(overlaps({ x: [0, 1.6], z: [-1, 1] }), true);
    assert.equal(overlaps({ x: [2.4, 3], z: [0.1, 1] }), true);
  });

  test("misses a patch beside the extent on either axis", (): void => {
    const overlaps = prepareQuadrupedFootingOverlap(box, at(2, 0));
    assert.equal(overlaps({ x: [0, 1.49], z: [-1, 1] }), false);
    assert.equal(overlaps({ x: [2.51, 3], z: [-1, 1] }), false);
    assert.equal(overlaps({ x: [0, 3], z: [0.13, 1] }), false);
    assert.equal(overlaps({ x: [0, 3], z: [-1, -0.13] }), false);
    assert.equal(overlaps({ x: [0, 3], z: [0.12, 1] }), true);
  });

  test("reads the extent the box's turn gives", (): void => {
    // A quarter turn about Y lays the 1 m side along Z.
    const turned: IAutoMovieTransform = {
      ...at(2, 0),
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    };
    const overlaps = prepareQuadrupedFootingOverlap(box, turned);
    assert.equal(overlaps({ x: [0, 1.9], z: [-1, 1] }), true);
    assert.equal(overlaps({ x: [0, 1.85], z: [-1, 1] }), false);
    assert.equal(overlaps({ x: [0, 3], z: [0.45, 1] }), true);
  });
});
